using System.IO.Compression;
using System.Text.Json.Nodes;

namespace Asterhall;

/// <summary>
/// Nos mods, rangés dans le programme (mods/*.zip, un dossier par archive). Asterhall les pose dans le jeu et les retire ;
/// c'est Startuner qui les règle. Un mod installé autrement n'est jamais touché.
/// </summary>
static class Mods
{
    static string Journal => Path.Combine(Reglages.Dossier, "mods.json"); // ce qu'Asterhall a posé, et rien d'autre
    public static readonly string[] Ids = ["blocs-logiques", "chantiers-express", "no-mans-bill"];
    static readonly object verrou = new();

    static ZipArchive Archive(string id) => new(typeof(Mods).Assembly.GetManifestResourceStream("mods/" + id + ".zip") ?? throw new Refus("Mod inconnu."));
    static List<ZipArchiveEntry> Fichiers(ZipArchive z) => [.. z.Entries.Where(e => e.Name != "")];
    static string Dossier(ZipArchive z) => Fichiers(z)[0].FullName.Split('/')[0];
    static string? Racine() => Jeu.Dossier() is { } j ? Path.Combine(j, "GAMEDATA", "MODS") : null;

    /// <summary>« absent », « ici » (posé par Asterhall) ou « ailleurs » (installé à la main ou par Vortex).</summary>
    public static JsonArray Etat()
    {
        var r = new JsonArray(); string? racine = Racine(); var journal = Reglages.Json(Journal) ?? [];
        foreach (var id in Ids)
        {
            string etat = "absent", d; using (var z = Archive(id)) d = Dossier(z);
            if (racine != null && Directory.Exists(Path.Combine(racine, d))) etat = Reglages.Texte(journal, id) == Path.Combine(racine, d) ? "ici" : "ailleurs";
            else if (racine != null && Ailleurs(racine, id)) etat = "ailleurs";
            r.Add(new JsonObject { ["id"] = id, ["etat"] = etat });
        }
        return r;
    }
    // Vortex peut renommer le dossier : le nom écrit par l'auteur, à la première ligne « @mod », le reconnaît quand même.
    static bool Ailleurs(string racine, string id)
    {
        if (!Directory.Exists(racine)) return false;
        if (id == "no-mans-bill" && Directory.Exists(Path.Combine(racine, "Demi-Consommation"))) return true; // son premier nom, remplacé par Startuner
        string nom; using (var z = Archive(id)) nom = Nom(new StreamReader(Fichiers(z).First(x => x.Name == "nmsMCM_infos.txt").Open()));
        foreach (var d in Directory.GetDirectories(racine))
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
            if (Directory.Exists(cible) || Ailleurs(racine, id)) throw new Refus("Ce mod est déjà dans le jeu. Asterhall n'y touche pas.");
            try
            {
                if (Directory.Exists(neuf)) Directory.Delete(neuf, true);
                foreach (var e in Fichiers(z)) { string f = Path.Combine(neuf, Path.Combine(e.FullName.Split('/')[1..])); Directory.CreateDirectory(Path.GetDirectoryName(f)!); e.ExtractToFile(f); }
                Directory.Move(neuf, cible); // d'un seul coup : jamais un mod à moitié copié
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException) { try { if (Directory.Exists(neuf)) Directory.Delete(neuf, true); } catch (IOException) { } throw new Refus("Windows n'a pas laissé copier le mod. Rien n'a changé. (" + e.Message + ")"); }
            var j = Reglages.Json(Journal) ?? []; j[id] = cible; Reglages.Ecrire(Journal, j.ToJsonString());
        }
    }

    public static void Retirer(string id)
    {
        lock (verrou)
        {
            if (!Ids.Contains(id)) throw new Refus("Mod inconnu.");
            string racine = Pret(); var j = Reglages.Json(Journal) ?? []; using var z = Archive(id); string cible = Path.Combine(racine, Dossier(z));
            if (Reglages.Texte(j, id) != cible) throw new Refus("Ce mod n'a pas été installé par Asterhall. Retire-le comme tu l'as installé.");
            try
            {
                foreach (var e in Fichiers(z)) if (Path.Combine(cible, Path.Combine(e.FullName.Split('/')[1..])) is var f && File.Exists(f)) File.Delete(f);
                // Les dossiers vides, du plus profond au plus proche. Un fichier ajouté par le joueur ou par Startuner reste.
                if (Directory.Exists(cible)) foreach (var d in Directory.GetDirectories(cible, "*", SearchOption.AllDirectories).OrderByDescending(x => x.Length).Append(cible)) if (!Directory.EnumerateFileSystemEntries(d).Any()) Directory.Delete(d);
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException) { throw new Refus("Windows n'a pas laissé retirer tous les fichiers. (" + e.Message + ")"); }
            j.Remove(id); Reglages.Ecrire(Journal, j.ToJsonString());
        }
    }
}
