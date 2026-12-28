using System.Buffers.Binary;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace Asterhall;

/// <summary>L'apparence du personnage dans la dernière sauvegarde du jeu. La sauvegarde est seulement lue, jamais modifiée.</summary>
static class Personnage
{
    /// <summary>Pour les essais : un dossier de copies de sauvegardes.</summary>
    public static string? DossierChoisi;
    static (string Fichier, DateTime Date, JsonObject? Rendu) garde;

    static IEnumerable<string> Dossiers()
    {
        if (DossierChoisi != null) return [DossierChoisi];
        string r = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "HelloGames", "NMS");
        return Directory.Exists(r) ? Directory.GetDirectories(r).Where(d => Path.GetFileName(d) is var n && (n.StartsWith("st_") || n == "DefaultUser")) : [];
    }

    /// <summary>{ date, apparence } ou rien : pas de sauvegarde, pas de personnage choisi, ou un format que l'on ne connaît pas.</summary>
    public static JsonObject? Dernier()
    {
        try
        {
            var f = Dossiers().SelectMany(d => Directory.GetFiles(d, "save*.hg")).Select(x => new FileInfo(x)).OrderByDescending(x => x.LastWriteTimeUtc).FirstOrDefault();
            if (f == null) return null;
            if (garde.Fichier != f.FullName || garde.Date != f.LastWriteTimeUtc)
            {
                var a = Apparence(Ouvrir(f.FullName));
                garde = (f.FullName, f.LastWriteTimeUtc, a == null ? null : new JsonObject { ["date"] = new DateTimeOffset(f.LastWriteTimeUtc).ToUnixTimeMilliseconds(), ["apparence"] = a });
            }
        }
        // Le jeu est peut-être en train d'enregistrer : on garde ce que l'on savait, et on relira au prochain passage.
        catch (Exception e) when (e is IOException or UnauthorizedAccessException or JsonException or InvalidDataException or InvalidOperationException or KeyNotFoundException or IndexOutOfRangeException or ArgumentException or FormatException) { }
        return garde.Rendu?.DeepClone() as JsonObject;
    }

    // --- Le fichier : des blocs LZ4 à la suite, chacun avec sa taille ------------------
    static byte[] Ouvrir(string f)
    {
        byte[] b; using (var s = new FileStream(f, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete)) { if (s.Length > 64 << 20) throw new InvalidDataException(); b = new byte[s.Length]; s.ReadExactly(b); }
        var r = new MemoryStream(); int i = 0;
        while (i + 16 <= b.Length && BinaryPrimitives.ReadUInt32LittleEndian(b.AsSpan(i)) == 0xFEEDA1E5)
        {
            int c = BinaryPrimitives.ReadInt32LittleEndian(b.AsSpan(i + 4)), d = BinaryPrimitives.ReadInt32LittleEndian(b.AsSpan(i + 8));
            if (c < 0 || d is < 0 or > 1 << 24 || r.Length + d > 256 << 20) throw new InvalidDataException();
            r.Write(Bloc(b.AsSpan(i + 16, c), d)); i += 16 + c;
        }
        return r.Length > 0 ? r.ToArray() : b; // une sauvegarde peut aussi ne pas être compressée
    }
    static byte[] Bloc(ReadOnlySpan<byte> s, int taille)
    {
        var o = new byte[taille]; int i = 0, k = 0;
        int Suite(ReadOnlySpan<byte> s, int n) { if (n == 15) { byte c; do { c = s[i++]; n += c; } while (c == 255); } return n; }
        while (i < s.Length)
        {
            int t = s[i++], n = Suite(s, t >> 4); s.Slice(i, n).CopyTo(o.AsSpan(k)); i += n; k += n; if (i >= s.Length) break;
            int e = s[i] | s[i + 1] << 8; i += 2; if (e == 0 || e > k) throw new InvalidDataException();
            for (n = Suite(s, t & 15) + 4; n > 0; n--, k++) o[k] = o[k - e];
        }
        return k == taille ? o : throw new InvalidDataException();
    }

    // --- Le contenu : du JSON dont les noms sont codés par le jeu ----------------------
    const string Contexte = "XTp", Principal = "vLc", Expedition = "2YS", Joueur = "6f=", Personnages = "l:j", Donnees = "wnR", Pieces = "SMP", Motifs = "T>1", MotifDe = "@6c", MotifNom = "=Cv",
        Couleurs = "Aak", Palette = "RVl", Variante = "Ty=", Couleur = "xEg", Formes = "gsg", Os = "tIm", Taille = "unY";

    static JsonObject? Apparence(byte[] b)
    {
        int fin = b.Length; while (fin > 0 && b[fin - 1] is 0 or 10 or 13) fin--;
        for (int i = 0; i < fin; i++) if (b[i] > 126 || b[i] < 32) b[i] = (byte)'?'; // les textes du joueur ne nous servent pas, et ne sont pas toujours valides
        using var j = JsonDocument.Parse(b.AsMemory(0, fin)); var r = j.RootElement;
        var d = r.GetProperty(r.GetProperty(Contexte).GetString() == "Season" ? Expedition : Principal).GetProperty(Joueur).GetProperty(Personnages)[0].GetProperty(Donnees);
        static string T(JsonElement e) => (e.GetString() ?? "").TrimStart('^');
        static double N(JsonElement e) => Math.Round(e.GetDouble(), 3);
        var g = new JsonArray(); foreach (var x in d.GetProperty(Pieces).EnumerateArray()) g.Add(T(x));
        if (g.Count == 0) return null;
        JsonObject t = [], c = [], o = [];
        foreach (var x in d.GetProperty(Motifs).EnumerateArray()) t[T(x.GetProperty(MotifDe))] = T(x.GetProperty(MotifNom));
        foreach (var x in d.GetProperty(Couleurs).EnumerateArray()) { var p = x.GetProperty(Palette); var v = x.GetProperty(Couleur); c[p.GetProperty(Palette).GetString() + " " + p.GetProperty(Variante).GetString()] = new JsonArray(N(v[0]), N(v[1]), N(v[2])); }
        foreach (var x in d.GetProperty(Formes).EnumerateArray()) o[T(x.GetProperty(Os))] = N(x.GetProperty(Taille));
        return new() { ["g"] = g, ["t"] = t, ["c"] = c, ["o"] = o, ["s"] = d.TryGetProperty(Taille, out var s) ? N(s) : 1 };
    }

    /// <summary>Une apparence reçue d'ailleurs, réduite à ce que l'on connaît. Rien si elle est mal formée.</summary>
    public static JsonObject? Verifier(JsonNode? n)
    {
        try
        {
            if (n is not JsonObject a || a["g"] is not JsonArray g || g.Count is 0 or > 40) return null;
            static bool Id(string s) => System.Text.RegularExpressions.Regex.IsMatch(s, "^[A-Za-z0-9_ ]{1,60}$");
            var r = new JsonObject { ["g"] = new JsonArray([.. g.Select(x => (JsonNode)x!.GetValue<string>())]) }; if (r["g"]!.AsArray().Any(x => !Id(x!.GetValue<string>()))) return null;
            JsonObject t = [], c = [], o = [];
            foreach (var (k, v) in a["t"]!.AsObject()) if (Id(k) && Id(v!.GetValue<string>())) t[k] = v.GetValue<string>();
            foreach (var (k, v) in a["c"]!.AsObject()) if (Id(k) && v!.AsArray() is { Count: 3 } l) c[k] = new JsonArray([.. l.Select(x => (JsonNode)Math.Clamp(x!.GetValue<double>(), 0, 1))]);
            foreach (var (k, v) in a["o"]!.AsObject()) if (Id(k)) o[k] = Math.Clamp(v!.GetValue<double>(), 0, 1);
            r["t"] = t; r["c"] = c; r["o"] = o; r["s"] = 1; return t.Count + c.Count + o.Count > 300 ? null : r;
        }
        catch (Exception e) when (e is InvalidOperationException or NullReferenceException or FormatException) { return null; }
    }
}
