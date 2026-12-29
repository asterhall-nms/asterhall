using System.Text.Json.Nodes;
using Moteur;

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
                var a = Apparence(Octets(f.FullName));
                garde = (f.FullName, f.LastWriteTimeUtc, a == null ? null : new JsonObject { ["date"] = new DateTimeOffset(f.LastWriteTimeUtc).ToUnixTimeMilliseconds(), ["apparence"] = a });
            }
        }
        // Le jeu est peut-être en train d'enregistrer : on garde ce que l'on savait, et on relira au prochain passage.
        catch (Exception e) when (e is IOException or UnauthorizedAccessException or InvalidDataException or ErreurSauvegarde or FormatException) { }
        return garde.Rendu?.DeepClone() as JsonObject;
    }

    // --- La lecture : le moteur de Starwright 2, repris tel quel dans Moteur/ -----------
    /// <summary>Les seuls champs qui nous servent, avec le code que le jeu leur donne (table des noms de MBINCompiler).</summary>
    static readonly TableNoms Noms = new([("XTp", "ActiveContext"), ("vLc", "BaseContext"), ("2YS", "ExpeditionContext"), ("6f=", "PlayerStateData"), ("l:j", "CharacterCustomisationData"), ("wnR", "CustomData"),
        ("SMP", "DescriptorGroups"), ("T>1", "TextureOptions"), ("@6c", "TextureOptionGroupName"), ("=Cv", "TextureOptionName"), ("Aak", "Colours"), ("RVl", "Palette"), ("Ty=", "ColourAlt"), ("xEg", "Colour"),
        ("gsg", "BoneScales"), ("tIm", "BoneName"), ("unY", "Scale")]);

    static byte[] Octets(string f)
    {
        using var s = new FileStream(f, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete); // le jeu garde la main sur son fichier
        if (s.Length > 64 << 20) throw new InvalidDataException(); var b = new byte[s.Length]; s.ReadExactly(b); return b;
    }

    /// <summary>g = pièces portées, t = motif de chaque pièce, c = couleurs, o = formes du corps, s = taille. Rien si aucun personnage n'est enregistré.</summary>
    static JsonObject? Apparence(byte[] fichier)
    {
        if (Contenu.Analyser(Conteneur.Decompresser(fichier), Noms).Joueur.Chercher("CharacterCustomisationData/0/CustomData") is not { } d) return null;
        static string Texte(Noeud n) => n.LireTexte().TrimStart('^');
        static double Arrondi(Noeud n) => Math.Round(n.LireDecimal(), 3);
        var g = new JsonArray([.. d["DescriptorGroups"].Enfants.Select(x => (JsonNode)Texte(x))]); if (g.Count == 0) return null;
        JsonObject t = [], c = [], o = [];
        foreach (var x in d["TextureOptions"].Enfants) t[Texte(x["TextureOptionGroupName"])] = Texte(x["TextureOptionName"]);
        foreach (var x in d["Colours"].Enfants) c[x.Trouver("Palette/Palette").LireTexte() + " " + x.Trouver("Palette/ColourAlt").LireTexte()] = new JsonArray([.. x["Colour"].Enfants.Take(3).Select(v => (JsonNode)Arrondi(v))]);
        foreach (var x in d["BoneScales"].Enfants) o[Texte(x["BoneName"])] = Arrondi(x["Scale"]);
        return new() { ["g"] = g, ["t"] = t, ["c"] = c, ["o"] = o, ["s"] = d.Champ("Scale") is { } s ? Arrondi(s) : 1 };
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
