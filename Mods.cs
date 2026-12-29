using System.IO.Compression;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;

namespace Asterhall;

/// <summary>
/// Nos mods, rangés dans le programme (mods/*.zip, un dossier par archive). Asterhall les pose dans le jeu et les retire ;
/// c'est Startuner qui les règle. Un mod installé autrement n'est jamais touché.
/// </summary>
static class Mods
{
    static string Journal => Path.Combine(Reglages.Dossier, "mods.json"); // ce qu'Asterhall a posé, et rien d'autre
    public static readonly string[] Ids = ["blocs-logiques", "chantiers-express", "no-mans-bill"];
    // Un mod qui a changé de nom : le dossier que posaient les versions d'avant. Jamais les deux à la fois dans le jeu.
    static readonly Dictionary<string, string> AncienNom = new() { ["blocs-logiques"] = "Blocs Logiques" };
    static readonly object verrou = new();

    static ZipArchive Archive(string id) => new(typeof(Mods).Assembly.GetManifestResourceStream("mods/" + id + ".zip") ?? throw new Refus("Mod inconnu."));
    static List<ZipArchiveEntry> Fichiers(ZipArchive z) => [.. z.Entries.Where(e => e.Name != "")];
    static string Dossier(ZipArchive z) => Fichiers(z)[0].FullName.Split('/')[0];
    static string? Racine() => Jeu.Dossier() is { } j ? Path.Combine(j, "GAMEDATA", "MODS") : null;

    // Le journal : { dossier, empreinte de l'archive posée, fichiers }. La 1.0.0 n'y écrivait que le dossier.
    static (string? Dossier, string? Empreinte, string[]? Fichiers) Pose(JsonObject j, string id) => j[id] is JsonObject o
        ? (Reglages.Texte(o, "dossier"), Reglages.Texte(o, "empreinte"), o["fichiers"] is JsonArray l ? [.. l.Select(x => x!.GetValue<string>())] : null) : (Reglages.Texte(j, id), null, null);
    static void Noter(JsonObject j, string id, string cible, ZipArchive z)
    {
        j[id] = new JsonObject { ["dossier"] = cible, ["empreinte"] = Empreinte(id), ["fichiers"] = new JsonArray([.. Fichiers(z).Select(e => (JsonNode)Relatif(e))]) }; Reglages.Ecrire(Journal, j.ToJsonString());
    }
    static string Relatif(ZipArchiveEntry e) => string.Join('/', e.FullName.Split('/')[1..]);
    static readonly System.Collections.Concurrent.ConcurrentDictionary<string, string> empreintes = new();
    static string Empreinte(string id) => empreintes.GetOrAdd(id, id => { using var s = typeof(Mods).Assembly.GetManifestResourceStream("mods/" + id + ".zip")!; return Convert.ToHexString(SHA256.HashData(s)); });

    /// <summary>Vrai si Asterhall contient une autre version que celle qu'il a posée. Une valeur réglée par le joueur ne compte pas.</summary>
    static bool Neuve(string id, string cible, string? empreinte)
    {
        if (empreinte != null) return empreinte != Empreinte(id);
        try { using var z = Archive(id); return Fichiers(z).Any(e => { string f = Path.Combine(cible, Relatif(e)); if (!File.Exists(f)) return true; using var s = e.Open(); var m = new MemoryStream(); s.CopyTo(m); return !SansValeurs(e.Name, m.ToArray()).AsSpan().SequenceEqual(SansValeurs(e.Name, File.ReadAllBytes(f))); }); }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException) { return false; }
    }
    static byte[] SansValeurs(string nom, byte[] b) => !nom.EndsWith(".EXML", StringComparison.OrdinalIgnoreCase) ? b : Encoding.Latin1.GetBytes(Regex.Replace(Encoding.Latin1.GetString(b), "value=\"[^\"]*\"|\r", ""));

    /// <summary>« absent », « ici » (posé par Asterhall), « ancien » (posé par Asterhall, une autre version est prête) ou « ailleurs » (installé à la main ou par Vortex).</summary>
    public static JsonArray Etat()
    {
        var r = new JsonArray(); string? racine = Racine(); var journal = Reglages.Json(Journal) ?? [];
        foreach (var id in Ids)
        {
            string etat = "absent", d; using (var z = Archive(id)) d = Dossier(z);
            bool renomme = false, deux = false;
            if (racine != null && Notre(racine, d, id, journal) is { } c)
            {
                renomme = Path.GetFileName(c) != d; deux = Ailleurs(racine, id, c);
                etat = !deux && Neuve(id, c, Pose(journal, id).Empreinte) ? "ancien" : "ici";
            }
            else if (racine != null && Ailleurs(racine, id)) etat = "ailleurs";
            r.Add(new JsonObject { ["id"] = id, ["etat"] = etat, ["renomme"] = renomme, ["deux"] = deux });
        }
        return r;
    }
    /// <summary>Le dossier du mod, sous son nom d'aujourd'hui ou celui d'avant, si c'est Asterhall qui l'a posé.</summary>
    static string? Notre(string racine, string d, string id, JsonObject journal)
    {
        string? p = Pose(journal, id).Dossier; return p != null && Directory.Exists(p) && (p == Path.Combine(racine, d) || AncienNom.TryGetValue(id, out var a) && p == Path.Combine(racine, a)) ? p : null;
    }
    // Vortex peut renommer le dossier : le nom écrit par l'auteur, à la première ligne « @mod », le reconnaît quand même.
    static bool Ailleurs(string racine, string id, string? sauf = null)
    {
        if (!Directory.Exists(racine)) return false;
        string actuel; using (var z = Archive(id)) actuel = Dossier(z);
        foreach (var x in new[] { actuel, AncienNom.GetValueOrDefault(id) }) if (x != null && Path.Combine(racine, x) is var c && c != sauf && Directory.Exists(c)) return true;
        if (id == "no-mans-bill" && Directory.Exists(Path.Combine(racine, "Demi-Consommation"))) return true; // son premier nom, remplacé par Startuner
        string nom; using (var z = Archive(id)) nom = Nom(new StreamReader(Fichiers(z).First(x => x.Name == "nmsMCM_infos.txt").Open()));
        foreach (var d in Directory.GetDirectories(racine).Where(x => x != sauf))
        {
            string f = Path.Combine(d, "nmsMCM_infos.txt");
            try { if (File.Exists(f) && Nom(new StreamReader(f)) == nom) return true; } catch (Exception e) when (e is IOException or UnauthorizedAccessException) { }
        }
        return false;
    }
    static string Nom(StreamReader r) { using (r) while (r.ReadLine() is { } l) if (l.StartsWith("@mod ")) return l[5..].Trim(); return ""; }

    static string Pret()
    {
        if (Jeu.Ouvert()) throw new Refus("No Man's Sky est ouvert. Ferme le jeu, puis réessaie.");
        return Racine() ?? throw new Refus("Le dossier de No Man's Sky est introuvable.");
    }

    public static void Installer(string id)
    {
        lock (verrou)
        {
            if (!Ids.Contains(id)) throw new Refus("Mod inconnu.");
            string racine = Pret(); using var z = Archive(id); string cible = Path.Combine(racine, Dossier(z)), neuf = Path.Combine(racine, "." + Dossier(z) + ".asterhall");
            if (Ailleurs(racine, id)) throw new Refus("Ce mod est déjà dans le jeu. Asterhall n'y touche pas.");
            try
            {
                Sortir(z, neuf);
                Directory.Move(neuf, cible); // d'un seul coup : jamais un mod à moitié copié
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException) { try { if (Directory.Exists(neuf)) Directory.Delete(neuf, true); } catch (IOException) { } throw new Refus("Windows n'a pas laissé copier le mod. Rien n'a changé. (" + e.Message + ")"); }
            Noter(Reglages.Json(Journal) ?? [], id, cible, z);
        }
    }
    static void Sortir(ZipArchive z, string ou)
    {
        if (Directory.Exists(ou)) Directory.Delete(ou, true);
        foreach (var e in Fichiers(z)) { string f = Path.Combine(ou, Relatif(e)); Directory.CreateDirectory(Path.GetDirectoryName(f)!); e.ExtractToFile(f); }
    }

    /// <summary>Remplace un mod posé par Asterhall par la version qu'il contient. L'ancienne est d'abord copiée dans le dossier d'Asterhall, puis revient à sa place si quelque chose échoue.</summary>
    public static void Remplacer(string id)
    {
        lock (verrou)
        {
            if (!Ids.Contains(id)) throw new Refus("Mod inconnu.");
            string racine = Pret(); var j = Reglages.Json(Journal) ?? []; using var z = Archive(id); string d = Dossier(z), cible = Path.Combine(racine, d);
            string avant = Notre(racine, d, id, j) ?? throw new Refus("Ce mod n'a pas été installé par Asterhall. Mets-le à jour comme tu l'as installé.");
            if (Ailleurs(racine, id, avant)) throw new Refus("Ce mod est présent deux fois dans le jeu. Retire l'un des deux, puis réessaie.");
            // À côté de MODS, et non dedans : le jeu ne lira jamais deux versions, même si Windows s'arrête au mauvais moment.
            string cote = Path.GetDirectoryName(racine)!, neuf = Path.Combine(cote, "." + d + ".asterhall"), vieux = Path.Combine(cote, "." + d + ".asterhall-avant"), copie = Path.Combine(Reglages.Dossier, "mods-avant", Path.GetFileName(avant));
            try
            {
                Sortir(z, neuf);
                if (Directory.Exists(copie)) Directory.Delete(copie, true);
                foreach (var f in Directory.GetFiles(avant, "*", SearchOption.AllDirectories)) { string c = Path.Combine(copie, Path.GetRelativePath(avant, f)); Directory.CreateDirectory(Path.GetDirectoryName(c)!); File.Copy(f, c); }
                if (Directory.Exists(vieux)) Directory.Delete(vieux, true);
                Directory.Move(avant, vieux);
                try { Directory.Move(neuf, cible); } catch { Directory.Move(vieux, avant); throw; }
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException) { try { if (Directory.Exists(neuf)) Directory.Delete(neuf, true); } catch (Exception x) when (x is IOException or UnauthorizedAccessException) { } throw new Refus("Windows n'a pas laissé remplacer le mod. L'ancienne version est toujours là. (" + e.Message + ")"); }
            Noter(j, id, cible, z);
            try { Directory.Delete(vieux, true); } catch (Exception e) when (e is IOException or UnauthorizedAccessException) { } // il sera effacé la prochaine fois
        }
    }

    public static void Retirer(string id)
    {
        lock (verrou)
        {
            if (!Ids.Contains(id)) throw new Refus("Mod inconnu.");
            string racine = Pret(); var j = Reglages.Json(Journal) ?? []; using var z = Archive(id); string d0 = Dossier(z), cible = Notre(racine, d0, id, j) ?? Path.Combine(racine, d0);
            var pose = Pose(j, id); if (pose.Dossier != cible) throw new Refus("Ce mod n'a pas été installé par Asterhall. Retire-le comme tu l'as installé.");
            try
            {
                // La 1.0.0 ne notait pas les fichiers. Ceux de MODELS/CUSTOM/CG_LOGIQUE sont tous à ce mod, même ceux qu'il n'a plus.
                string modeles = Path.Combine(cible, "MODELS", "CUSTOM", "CG_LOGIQUE");
                var liste = pose.Fichiers ?? [.. Fichiers(z).Select(Relatif), .. id == "blocs-logiques" && Directory.Exists(modeles) ? Directory.GetFiles(modeles, "*", SearchOption.AllDirectories).Select(x => Path.GetRelativePath(cible, x)) : []];
                foreach (var n in liste) if (Path.GetFullPath(Path.Combine(cible, n)) is var f && f.StartsWith(Path.GetFullPath(cible) + Path.DirectorySeparatorChar) && File.Exists(f)) File.Delete(f);
                // Les dossiers vides, du plus profond au plus proche. Un fichier ajouté par le joueur ou par Startuner reste.
                if (Directory.Exists(cible)) foreach (var d in Directory.GetDirectories(cible, "*", SearchOption.AllDirectories).OrderByDescending(x => x.Length).Append(cible)) if (!Directory.EnumerateFileSystemEntries(d).Any()) Directory.Delete(d);
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException) { throw new Refus("Windows n'a pas laissé retirer tous les fichiers. (" + e.Message + ")"); }
            j.Remove(id); Reglages.Ecrire(Journal, j.ToJsonString());
        }
    }
}
