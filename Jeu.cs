using System.Diagnostics;
using System.Text.RegularExpressions;

namespace Asterhall;

/// <summary>Le jeu installé et Steam : où ils sont, si le jeu est ouvert, et le nom du joueur.</summary>
static partial class Jeu
{
    const string Numero = "275850"; // No Man's Sky, sur Steam

    /// <summary>Pour les essais : un faux dossier de jeu et un faux Steam.</summary>
    public static string? DossierChoisi, SteamChoisi;
    static readonly bool faux = Environment.GetEnvironmentVariable("ASTERHALL_ESSAI_JEU_OUVERT") == "1";

    public static bool Ouvert() { var l = Process.GetProcessesByName("NMS"); foreach (var p in l) p.Dispose(); return faux || l.Length > 0; }

    static IEnumerable<string> Steam()
    {
        if (SteamChoisi != null) return [SteamChoisi];
        if (!OperatingSystem.IsWindows()) return [];
        return new[] { Microsoft.Win32.Registry.GetValue(@"HKEY_CURRENT_USER\Software\Valve\Steam", "SteamPath", null) as string, @"C:\Program Files (x86)\Steam" }.OfType<string>().Where(Directory.Exists);
    }

    /// <summary>Le dossier du jeu, dans l'une des bibliothèques Steam.</summary>
    public static string? Dossier()
    {
        if (DossierChoisi != null) return DossierChoisi;
        try
        {
            var l = new List<string>();
            foreach (var s in Steam())
            {
                l.Add(s); string v = Path.Combine(s, "steamapps", "libraryfolders.vdf");
                if (File.Exists(v)) foreach (Match m in Bibliotheque().Matches(File.ReadAllText(v))) l.Add(m.Groups[1].Value.Replace(@"\\", @"\"));
            }
            return l.Select(x => Path.GetFullPath(Path.Combine(x, "steamapps", "common", "No Man's Sky"))).FirstOrDefault(x => Directory.Exists(Path.Combine(x, "GAMEDATA")));
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException) { return null; }
    }

    /// <summary>Le nom affiché du dernier compte Steam utilisé sur ce PC. Lu dans un fichier de Steam, sans rien demander à Internet.</summary>
    public static string Pseudo()
    {
        try
        {
            foreach (var s in Steam())
            {
                string f = Path.Combine(s, "config", "loginusers.vdf"); if (!File.Exists(f)) continue;
                var l = Compte().Matches(File.ReadAllText(f)).Select(m => m.Groups[1].Value).ToList();
                var c = l.Find(x => Recent().IsMatch(x)) ?? l.FirstOrDefault();
                if (c != null && Nom().Match(c) is { Success: true } n) return Profil.Propre(n.Groups[1].Value.Replace("\\\"", "\"").Replace(@"\\", @"\"));
            }
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException) { }
        return "";
    }

    public static void Lancer()
    {
        if (Ouvert()) throw new Refus("No Man's Sky est déjà ouvert.");
        if (!OperatingSystem.IsWindows()) return;
        using (var k = Microsoft.Win32.Registry.ClassesRoot.OpenSubKey(@"steam\shell\open\command")) if (k == null) throw new Refus("Steam est introuvable sur ce PC. Lance le jeu comme d'habitude.");
        try { Process.Start(new ProcessStartInfo("steam://rungameid/" + Numero) { UseShellExecute = true })?.Dispose(); }
        catch (Exception e) when (e is System.ComponentModel.Win32Exception or InvalidOperationException) { throw new Refus("Windows n'a pas pu lancer le jeu."); }
    }

    [GeneratedRegex("\"path\"\\s+\"([^\"]+)\"")] private static partial Regex Bibliotheque();
    [GeneratedRegex("\"\\d{5,20}\"\\s*\\{([^{}]*)\\}")] private static partial Regex Compte();
    [GeneratedRegex("\"MostRecent\"\\s+\"1\"", RegexOptions.IgnoreCase)] private static partial Regex Recent();
    [GeneratedRegex("\"PersonaName\"\\s+\"((?:[^\"\\\\]|\\\\.)*)\"")] private static partial Regex Nom();
}
