using System.IO.Compression;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace Asterhall;

/// <summary>Une version publiée sur GitHub : la chercher, la télécharger, la contrôler, puis la mettre en place sans jamais laisser un dossier à moitié rempli.</summary>
static partial class Publication
{
    const long Limite = 300L << 20;
    public sealed record Derniere(string Version, string Notes, string Date, string Url, string Empreinte, long Taille);

    // Les essais remplacent GitHub par un serveur local. Toute autre adresse est ignorée.
    static readonly string? Essai = Environment.GetEnvironmentVariable("ASTERHALL_ESSAI_MAJ") is { } e && e.StartsWith("http://127.0.0.1:") ? e : null;
    static readonly HttpClient client = Client();
    static HttpClient Client() { var c = new HttpClient { Timeout = Timeout.InfiniteTimeSpan }; c.DefaultRequestHeaders.UserAgent.ParseAdd("Asterhall/" + MiseAJour.Version); return c; }

    [GeneratedRegex(@"^v?(\d{1,5})\.(\d{1,5})\.(\d{1,5})$")] private static partial Regex Numero();
    public static Version? Lire(string s) => Numero().IsMatch(s) ? Version.Parse(s.TrimStart('v')) : null;
    public static bool PlusRecente(string a, string b) => Lire(a) is { } x && Lire(b) is { } y && x > y;

    // GitHub limite le nombre de questions par heure : une réponse sert dix minutes, sauf si le joueur demande à actualiser.
    static readonly Dictionary<string, (DateTime Quand, Derniere? V)> vues = [];

    /// <summary>La dernière version publiée, ou rien si l'outil n'en a pas encore.</summary>
    public static async Task<Derniere?> Chercher(string[] depots, bool neuf)
    {
        string cle = depots[0]; lock (vues) if (!neuf && vues.TryGetValue(cle, out var g) && DateTime.UtcNow - g.Quand < TimeSpan.FromMinutes(10)) return g.V;
        using var fin = new CancellationTokenSource(TimeSpan.FromSeconds(12)); Derniere? v = null;
        try
        {
            foreach (var depot in depots)
            {
                using var q = new HttpRequestMessage(HttpMethod.Get, $"{Essai ?? "https://api.github.com"}/repos/{Comptes[0]}/{depot}/releases/latest"); q.Headers.Accept.ParseAdd("application/vnd.github+json");
                using var r = await client.SendAsync(q, fin.Token);
                if (r.StatusCode is System.Net.HttpStatusCode.Forbidden or System.Net.HttpStatusCode.TooManyRequests) throw new Refus("GitHub demande d'attendre un peu avant de chercher à nouveau.");
                if (r.StatusCode == System.Net.HttpStatusCode.NotFound) continue; // l'autre nom du dépôt, s'il en a un
                if (!r.IsSuccessStatusCode) throw new Refus("GitHub ne répond pas correctement pour l'instant (" + (int)r.StatusCode + "). Réessaie plus tard.");
                using var j = JsonDocument.Parse(await r.Content.ReadAsStringAsync(fin.Token)); v = Choisir(j.RootElement, depots); break;
            }
        }
        catch (Exception e) when (e is HttpRequestException or OperationCanceledException or JsonException or KeyNotFoundException or InvalidOperationException) { throw new Refus("Impossible de joindre GitHub. Vérifie ta connexion, puis réessaie."); }
        lock (vues) vues[cle] = (DateTime.UtcNow, v); return v;
    }
    // Les dépôts ont quitté le second compte pour le premier. Une réponse redirigée peut encore citer l'ancienne adresse.
    static readonly string[] Comptes = ["asterhall-nms", "clement669"];
    [GeneratedRegex(@"^v?\d{1,5}\.\d{1,5}\.\d{1,5}/[A-Za-z0-9_.-]+\.(zip|exe)\z")] private static partial Regex Fichier();
    /// <summary>Vrai pour un fichier publié dans ce dépôt, chez l'un de nos deux comptes. Toute autre adresse est refusée.</summary>
    static bool Permise(string url, string[] depots) => Comptes.SelectMany(c => depots.Select(d => $"{Essai ?? "https://github.com"}/{c}/{d}/releases/download/")).Any(d => url.StartsWith(d, StringComparison.Ordinal) && Fichier().IsMatch(url[d.Length..]));
    static Derniere? Choisir(JsonElement o, string[] depots)
    {
        if (Lire(o.GetProperty("tag_name").GetString() ?? "") is not { } v) return null;
        string T(string k) => o.TryGetProperty(k, out var x) && x.ValueKind == JsonValueKind.String ? x.GetString()! : "";
        foreach (var a in o.GetProperty("assets").EnumerateArray())
        {
            string url = a.GetProperty("browser_download_url").GetString() ?? "", s = a.TryGetProperty("digest", out var d) && d.ValueKind == JsonValueKind.String ? d.GetString()! : "";
            if (Permise(url, depots)) return new(v.ToString(3), T("body"), T("published_at"), url, s, a.GetProperty("size").GetInt64());
        }
        return null;
    }

    /// <summary>Télécharge et contrôle la version dans un fichier provisoire. L'appelant l'efface.</summary>
    static async Task<string> Telecharger(Derniere m, Action<long, long> avance)
    {
        if (!m.Empreinte.StartsWith("sha256:") || m.Taille is <= 0 or > Limite) throw new Refus("Cette version ne peut pas être contrôlée. Rien n'a été installé.");
        string f = Path.Combine(Reglages.Dossier, "telechargement-" + Guid.NewGuid().ToString("N")); Directory.CreateDirectory(Reglages.Dossier); bool bon = false;
        try
        {
            using var r = await client.GetAsync(m.Url, HttpCompletionOption.ResponseHeadersRead); r.EnsureSuccessStatusCode();
            using var h = IncrementalHash.CreateHash(HashAlgorithmName.SHA256); long n = 0;
            await using (var s = await r.Content.ReadAsStreamAsync()) await using (var o = File.Create(f))
            {
                var b = new byte[1 << 17]; DateTime dit = default;
                while (true)
                {
                    using var fin = new CancellationTokenSource(TimeSpan.FromSeconds(45)); int l = await s.ReadAsync(b, fin.Token); if (l == 0) break;
                    n += l; if (n > m.Taille) break; h.AppendData(b, 0, l); await o.WriteAsync(b.AsMemory(0, l));
                    if (DateTime.UtcNow - dit > TimeSpan.FromMilliseconds(90)) { dit = DateTime.UtcNow; avance(n, m.Taille); }
                }
            }
            avance(m.Taille, m.Taille);
            if (n != m.Taille || !Convert.ToHexString(h.GetHashAndReset()).Equals(m.Empreinte[7..], StringComparison.OrdinalIgnoreCase)) throw new Refus("Le fichier reçu est différent de celui publié. Rien n'a été installé.");
            bon = true; return f;
        }
        catch (Exception e) when (e is HttpRequestException or OperationCanceledException or HttpIOException) { throw new Refus("Le téléchargement s'est interrompu. Rien n'a été installé."); }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException) { throw new Refus("Windows n'a pas pu enregistrer le téléchargement. Rien n'a été installé. (" + e.Message + ")"); }
        finally { if (!bon) try { File.Delete(f); } catch (IOException) { } }
    }

    /// <summary>Met la version en place : « programme » est remplacé, les fichiers permis vont à côté de lui. En cas d'échec, les fichiers d'origine reviennent.</summary>
    public static async Task Installer(Derniere m, string permis, string programme, Action<long, long> avance, Action? avantDePoser = null)
    {
        string recu = await Telecharger(m, avance), dossier = Path.GetDirectoryName(programme)!, neuf = Path.Combine(dossier, "nouvelle-version"); var faits = new List<(string Cible, bool Avant)>(); bool fini = false, cree = !Directory.Exists(dossier);
        try
        {
            if (Directory.Exists(neuf)) Directory.Delete(neuf, true);
            Directory.CreateDirectory(neuf); var noms = new List<string>();
            if (m.Url.EndsWith(".exe")) { File.Copy(recu, Path.Combine(neuf, "programme.exe")); noms.Add("programme.exe"); }
            else using (var z = ZipFile.OpenRead(recu))
                    foreach (var x in z.Entries.Where(x => Regex.IsMatch(x.FullName.Replace('\\', '/'), permis)))
                    {
                        string n = x.FullName.Replace('\\', '/'), f = Path.Combine(neuf, n); Directory.CreateDirectory(Path.GetDirectoryName(f)!); x.ExtractToFile(f); noms.Add(n);
                    }
            if (noms.Count(x => x.EndsWith(".exe")) != 1) throw new Refus("L'archive publiée est incomplète. Rien n'a été installé.");
            avantDePoser?.Invoke();
            // Windows laisse renommer un fichier ouvert, mais pas le remplacer.
            foreach (var n in noms)
            {
                string cible = n.EndsWith(".exe") ? programme : Path.Combine(dossier, n); Directory.CreateDirectory(Path.GetDirectoryName(cible)!);
                File.Delete(cible + ".ancien"); bool avant = File.Exists(cible);
                if (avant) File.Move(cible, cible + ".ancien");
                faits.Add((cible, avant)); File.Move(Path.Combine(neuf, n), cible);
                if (n.EndsWith(".exe") && !OperatingSystem.IsWindows()) { File.SetUnixFileMode(cible, (UnixFileMode)0b111_101_101); File.WriteAllText(cible + ".version", m.Version); }
            }
            fini = true;
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException or InvalidDataException)
        {
            foreach (var (cible, avant) in Enumerable.Reverse(faits)) { File.Delete(cible); if (avant) File.Move(cible + ".ancien", cible); }
            throw new Refus("Windows n'a pas laissé remplacer les fichiers. Rien n'a changé. (" + e.Message + ")");
        }
        finally
        {
            try { File.Delete(recu); if (Directory.Exists(neuf)) Directory.Delete(neuf, true); if (!fini && cree && Directory.Exists(dossier) && !Directory.EnumerateFileSystemEntries(dossier).Any()) Directory.Delete(dossier); } catch (Exception e) when (e is IOException or UnauthorizedAccessException) { }
        }
        foreach (var (cible, avant) in faits) if (avant) try { File.Delete(cible + ".ancien"); } catch (Exception e) when (e is IOException or UnauthorizedAccessException) { } // encore ouvert : effacé au prochain démarrage
    }

    /// <summary>Un téléchargement coupé net par une panne ne doit pas rester sur le disque.</summary>
    public static void Nettoyer()
    {
        try { foreach (var f in Directory.GetFiles(Reglages.Dossier, "telechargement-*")) File.Delete(f); } catch (Exception e) when (e is IOException or UnauthorizedAccessException) { }
    }
}

/// <summary>Les outils que le joueur installe, met à jour ou retire depuis Asterhall.</summary>
static class Installation
{
    /// <summary>Là où Asterhall range les outils qu'il installe. Un outil installé ailleurs est mis à jour sur place.</summary>
    public static string Racine { get; } = Environment.GetEnvironmentVariable("ASTERHALL_ESSAI_OUTILS") is { Length: > 0 } e ? e : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "Asterhall");
    static string Maison(Outil o) => Path.Combine(Racine, o.Nom);
    public static bool Ici(Outil o, string exe) => string.Equals(Path.GetDirectoryName(exe), Maison(o), StringComparison.OrdinalIgnoreCase);
    static readonly HashSet<string> enCours = [];

    static void Fermer(Outil o, string exe) { if (Liaison.Ouvert(exe)) throw new Refus(o.Nom + " est ouvert. Ferme-le, puis réessaie."); }

    public static async Task Installer(string role, Action<long, long> avance)
    {
        var o = Liaison.Outil(role); lock (enCours) if (!enCours.Add(role)) throw new Refus(o.Nom + " est déjà en cours d'installation.");
        try
        {
            string exe = Liaison.Trouver(role) ?? Path.Combine(Maison(o), o.Nom + ".exe"); bool la = File.Exists(exe); if (la) Fermer(o, exe);
            var m = await Publication.Chercher(o.Depots, false) ?? throw new Refus(o.Nom + " n'a pas encore de version à télécharger.");
            if (la && Liaison.VersionDe(exe) is { Length: > 0 } v && !Publication.PlusRecente(m.Version, v)) { Liaison.NoterOutil(role, exe); return; }
            await Publication.Installer(m, o.Fichiers, exe, avance, () => { if (la) Fermer(o, exe); });
            Liaison.NoterOutil(role, exe);
        }
        finally { lock (enCours) enCours.Remove(role); }
    }

    /// <summary>Retire un outil installé par Asterhall. Ses réglages et les copies de sauvegarde, rangés ailleurs, restent.</summary>
    public static void Retirer(string role)
    {
        var o = Liaison.Outil(role); string exe = Liaison.Trouver(role) ?? throw new Refus(o.Nom + " n'est plus à sa place.");
        if (!Ici(o, exe)) throw new Refus(o.Nom + " n'a pas été installé par Asterhall. Pour le retirer, supprime son dossier.");
        Fermer(o, exe);
        try
        {
            // Seulement ce que l'on a posé : un fichier rangé là par le joueur reste.
            string d = Maison(o); File.Delete(exe);
            foreach (var f in Directory.GetFiles(d, "*", SearchOption.AllDirectories)) if (System.Text.RegularExpressions.Regex.IsMatch(Path.GetRelativePath(d, f).Replace('\\', '/'), o.Fichiers) || f.EndsWith(".ancien") || f == exe + ".version") File.Delete(f);
            foreach (var x in Directory.GetDirectories(d).Append(d)) if (!Directory.EnumerateFileSystemEntries(x).Any()) Directory.Delete(x);
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException) { throw new Refus("Windows n'a pas laissé retirer tous les fichiers. (" + e.Message + ")"); }
    }
}
