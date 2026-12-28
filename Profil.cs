using System.Text.Json.Nodes;
using System.Text.RegularExpressions;

namespace Asterhall;

/// <summary>
/// Le profil du joueur, dans le dossier commun aux Stargiciels. Asterhall est le seul à écrire profil.json et avatar.png ; les autres les lisent.
/// Starwright peut proposer un avatar en déposant avatar-propose.json. Le format est décrit dans docs/PROFIL.md : ne pas en changer les noms.
/// </summary>
static partial class Profil
{
    static string? Commun(string f) => Liaison.Dossier is { Length: > 0 } d ? Path.Combine(d, f) : null;
    static string Fichier => Commun("profil.json") ?? Path.Combine(Reglages.Dossier, "profil.json");
    static string Image => Commun("avatar.png") ?? Path.Combine(Reglages.Dossier, "avatar.png");
    static string Tenue => Path.Combine(Reglages.Dossier, "avatar.json"); // l'apparence dessinée, pour pouvoir la refaire avec un autre fond
    static string Recue => Path.Combine(Reglages.Dossier, "propose.json");

    /// <summary>Un pseudo d'une ligne, sans caractères invisibles, de 32 caractères au plus.</summary>
    public static string Propre(string s)
    {
        s = Espaces().Replace(Invisibles().Replace(s, " "), " ").Trim(); var e = new System.Globalization.StringInfo(s);
        return e.LengthInTextElements > 32 ? e.SubstringByTextElements(0, 32).Trim() : s;
    }

    /// <summary>Le profil enregistré, complété des valeurs de départ. « neuf » : l'avatar n'a encore jamais été dessiné.</summary>
    public static JsonObject Lire()
    {
        var p = Reglages.Json(Fichier); string steam = Jeu.Pseudo(), origine = Reglages.Texte(p, "origine") is "choisi" or "hasard" or "steam" ? Reglages.Texte(p, "origine")! : steam != "" ? "steam" : "hasard";
        string pseudo = origine == "steam" && steam != "" ? steam : Propre(Reglages.Texte(p, "pseudo") ?? ""), avatar = Reglages.Texte(p, "avatar") is { } a && Choix().IsMatch(a) ? a : "personnage";
        bool Vrai(string k, bool d) => p?[k] is JsonValue v && v.TryGetValue<bool>(out var b) ? b : d;
        return new()
        {
            ["pseudo"] = pseudo, ["origine"] = origine, ["avatar"] = avatar, ["suivre"] = Vrai("suivre", true), ["fond"] = Reglages.Texte(p, "fond") is { } f && Teinte().IsMatch(f) ? f : "#2a5790",
            ["version"] = p?["version"] is JsonValue n && n.TryGetValue<int>(out var i) ? i : 0, ["neuf"] = p == null || !File.Exists(Image), ["steam"] = steam,
            ["tenue"] = Personnage.Verifier(Reglages.Json(Tenue)), ["propose"] = Personnage.Verifier(Reglages.Json(Recue)),
        };
    }

    /// <summary>Change ce que la page envoie, et rien d'autre. « image » : l'avatar dessiné, en PNG ; « tenue » : l'apparence qu'il montre.</summary>
    public static JsonObject Changer(JsonObject c)
    {
        var p = Lire(); int version = p["version"]!.GetValue<int>();
        if (Reglages.Texte(c, "pseudo") is { } n) { n = Propre(n); if (n == "") throw new Refus("Écris au moins une lettre."); p["pseudo"] = n; }
        if (Reglages.Texte(c, "origine") is { } o) p["origine"] = o is "choisi" or "hasard" or "steam" ? o : throw new Refus("Demande inconnue.");
        if (Reglages.Texte(c, "avatar") is { } a) p["avatar"] = Choix().IsMatch(a) ? a : throw new Refus("Avatar inconnu.");
        if (Reglages.Texte(c, "fond") is { } f) p["fond"] = Teinte().IsMatch(f) ? f : throw new Refus("Couleur inconnue.");
        if (c["suivre"] is JsonValue s && s.TryGetValue<bool>(out var v)) p["suivre"] = v;
        if (Reglages.Texte(c, "image") is { } i)
        {
            byte[] b; try { b = Convert.FromBase64String(i); } catch (FormatException) { throw new Refus("Cette image est illisible."); }
            if (b.Length is < 100 or > 2 << 20 || !b.AsSpan(0, 8).SequenceEqual(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 })) throw new Refus("Cette image est illisible.");
            Reglages.Ecrire(Image, b); version++;
        }
        if (c.ContainsKey("tenue")) { if (Personnage.Verifier(c["tenue"]) is { } t) Reglages.Ecrire(Tenue, t.ToJsonString()); else File.Delete(Tenue); }
        if (Reglages.Texte(p, "avatar") == "starwright") File.Delete(Recue);
        if (Reglages.Texte(p, "pseudo") == "") throw new Refus("Écris au moins une lettre.");
        Reglages.Ecrire(Fichier, new JsonObject
        {
            ["format"] = 1, ["pseudo"] = Reglages.Texte(p, "pseudo"), ["origine"] = Reglages.Texte(p, "origine"), ["avatar"] = Reglages.Texte(p, "avatar"), ["suivre"] = p["suivre"]!.GetValue<bool>(),
            ["fond"] = Reglages.Texte(p, "fond"), ["version"] = version, ["modifie"] = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ssZ"),
        }.ToJsonString(new() { WriteIndented = true, Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping }));
        return Lire();
    }

    public static byte[]? Avatar() { try { return File.Exists(Image) ? File.ReadAllBytes(Image) : null; } catch (Exception e) when (e is IOException or UnauthorizedAccessException) { return null; } }

    /// <summary>Prend l'avatar déposé par Starwright, s'il y en a un. La page le dessinera.</summary>
    public static bool Recevoir()
    {
        if (Commun("avatar-propose.json") is not { } f || !File.Exists(f)) return false;
        var a = Personnage.Verifier(Reglages.Json(f)?["apparence"]);
        try { File.Delete(f); if (a == null) return false; Reglages.Ecrire(Recue, a.ToJsonString()); return true; }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException) { return false; }
    }

    [GeneratedRegex("^[a-z0-9-]{1,30}$")] private static partial Regex Choix();
    [GeneratedRegex("^#[0-9a-f]{6}$")] private static partial Regex Teinte();
    [GeneratedRegex(@"[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]")] private static partial Regex Invisibles();
    [GeneratedRegex(@"\s+")] private static partial Regex Espaces();
}
