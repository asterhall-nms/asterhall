using System.Text.Json.Nodes;

namespace Asterhall;

/// <summary>Une demande refusée, avec la phrase à montrer au joueur.</summary>
sealed class Refus(string m) : Exception(m);

/// <summary>Le dossier d'Asterhall : préférences, place de la fenêtre, demandes des autres outils.</summary>
static class Reglages
{
    public static string Dossier { get; } = Environment.GetEnvironmentVariable("ASTERHALL_ESSAI_DOSSIER") is { Length: > 0 } e ? e : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Asterhall");
    static string Demande => Path.Combine(Dossier, "demande.txt");
    static string Fichier => Path.Combine(Dossier, "reglages.json");
    static FileStream? seul;

    // Chaque réglage n'accepte que ces valeurs. La première est celle de départ.
    static readonly Dictionary<string, string[]> Permis = new()
    {
        ["theme"] = ["auto", "clair", "sombre"],
        ["ambiance"] = ["aster", "proue", "cadran", "boussole", "braise"],
        ["texture"] = ["facettes", "ciel", "grain", "aucune"],
        ["mouvement"] = ["complet", "doux", "aucun"],
        ["menu"] = ["ouvert", "reduit"],
        ["mods"] = ["oui", "non"],
        ["langue"] = ["auto", "fr", "en", "es", "pt", "de"],
        ["premier"] = ["save-editor", "mod-settings", "companion"],
    };

    public static JsonObject Lire()
    {
        var lu = Json(Fichier) ?? []; var r = new JsonObject();
        foreach (var (k, l) in Permis) r[k] = Texte(lu, k) is { } v && l.Contains(v) ? v : l[0];
        return r;
    }
    public static void Changer(string nom, string valeur)
    {
        if (!Permis.TryGetValue(nom, out var l) || !l.Contains(valeur)) throw new Refus("Réglage inconnu.");
        var r = Lire(); r[nom] = valeur; Ecrire(Fichier, r.ToJsonString());
    }

    public static JsonObject? Json(string f)
    {
        try { return File.Exists(f) && new FileInfo(f).Length < 1 << 20 ? JsonNode.Parse(File.ReadAllText(f)) as JsonObject : null; }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException or System.Text.Json.JsonException) { return null; }
    }
    public static string? Texte(JsonObject? o, string k) => o?[k] is JsonValue v && v.TryGetValue<string>(out var s) ? s : null;

    /// <summary>Écrit à côté, puis remplace : un autre outil ne lit jamais un fichier à moitié écrit.</summary>
    public static void Ecrire(string f, string t) => Ecrire(f, System.Text.Encoding.UTF8.GetBytes(t));
    public static void Ecrire(string f, byte[] o)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(f)!); string n = f + "." + Environment.ProcessId; File.WriteAllBytes(n, o);
        for (int i = 0; ; i++) try { File.Move(n, f, true); return; } catch (Exception e) when (i < 5 && e is IOException or UnauthorizedAccessException) { if (i >= 5) throw; Thread.Sleep(60); } // un autre outil est en train de le lire
    }

    /// <summary>Vrai pour le premier Asterhall ouvert. Les suivants lui passent leur page, puis s'arrêtent.</summary>
    public static bool Premier()
    {
        try { Directory.CreateDirectory(Dossier); seul = new FileStream(Path.Combine(Dossier, "ouvert"), FileMode.OpenOrCreate, FileAccess.ReadWrite, FileShare.None); try { File.Delete(Demande); } catch (IOException) { } return true; }
        catch (UnauthorizedAccessException) { return true; } // dossier protégé : tant pis pour la liaison, le lanceur doit s'ouvrir
        catch (IOException) { return false; }
    }
    public static void Demander(string page) => Ecrire(Demande, page);
    /// <summary>La page demandée par un autre outil, une seule fois. Vide : ramener seulement la fenêtre. Nul : rien.</summary>
    public static string? Prendre()
    {
        try { if (!File.Exists(Demande)) return null; string p = File.ReadAllText(Demande).Trim(); File.Delete(Demande); return Page(p); }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException) { return null; }
    }
    public static string Page(string? p) => p is "accueil" or "mods" or "profil" or "reglages" ? p : "";
}
