using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;

namespace Asterhall;

/// <summary>Un outil de la suite. Le rôle nomme son petit fichier dans le dossier commun : il ne change jamais.</summary>
sealed record Outil(string Role, string Nom, string[] Depots, string Fichiers);

/// <summary>
/// La liaison avec les autres Stargiciels. Au démarrage, chacun note où il se trouve dans un petit fichier d'un dossier commun ;
/// les autres n'ont plus qu'à le lire.
/// </summary>
static class Liaison
{
    const string Moi = "launcher.txt";
    // « Depots » : le nom du dépôt sur GitHub, puis celui d'avant.
    // « Fichiers » : les seuls que l'archive publiée a le droit de poser. Tout le reste est ignoré.
    public static readonly Outil[] Outils =
    [
        new("save-editor", "Starwright", ["starwright", "nms-save-editor"], @"^((?:Starwright|EditeurSauvegardeNMS)\.exe|LISEZMOI\.md|LICENCES-TIERS\.md|LICENSE|donnees/[a-z-]+\.zip)$"),
        new("mod-settings", "Startuner", ["startuner", "nms-mod-config-menu"], @"^Startuner\.exe$"),
        new("companion", "Stardex", ["stardex"], @"^(Stardex\.exe|LISEZMOI\.md|LICENCES-TIERS\.md|LICENSE)$"),
    ];
    static readonly Dictionary<string, DateTime> lances = [];
    public static Outil Outil(string role) => Outils.FirstOrDefault(o => o.Role == role) ?? throw new Refus("Outil inconnu.");

    /// <summary>Commun à toute la suite : ne pas le renommer. Hors de Windows, seulement pour les essais.</summary>
    public static string? Dossier => OperatingSystem.IsWindows() ? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "NMS Tools") : Environment.GetEnvironmentVariable("ASTERHALL_ESSAI_LIAISON");

    public static void Noter() => Noter(Moi, Environment.ProcessPath);
    static void Noter(string f, string? exe)
    {
        if (Dossier is not { Length: > 0 } d || exe == null) return;
        try { Directory.CreateDirectory(d); File.WriteAllText(Path.Combine(d, f), exe); } catch (Exception e) when (e is IOException or UnauthorizedAccessException) { }
    }
    /// <summary>Un outil qu'Asterhall vient d'installer n'a encore jamais été ouvert : on note sa place pour lui.</summary>
    public static void NoterOutil(string role, string exe) => Noter(role + ".txt", exe);

    /// <summary>Le programme d'un outil, s'il est toujours là où il l'a noté.</summary>
    public static string? Trouver(string role)
    {
        try
        {
            if (Dossier is not { Length: > 0 } d || Path.Combine(d, role + ".txt") is var f && !File.Exists(f)) return null;
            string exe = File.ReadAllText(f, Encoding.UTF8).Trim();
            return Path.IsPathFullyQualified(exe) && exe.EndsWith(".exe", StringComparison.OrdinalIgnoreCase) && File.Exists(exe) ? exe : null;
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException) { return null; }
    }

    /// <summary>Le numéro de version inscrit dans le programme. Hors de Windows, celui d'un petit fichier voisin, pour les essais.</summary>
    public static string VersionDe(string exe)
    {
        try
        {
            if (!OperatingSystem.IsWindows()) return File.Exists(exe + ".version") ? File.ReadAllText(exe + ".version").Trim() : "";
            var v = FileVersionInfo.GetVersionInfo(exe); return v.FileMajorPart + v.FileMinorPart + v.FileBuildPart == 0 ? "" : $"{v.FileMajorPart}.{v.FileMinorPart}.{v.FileBuildPart}";
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException) { return ""; }
    }

    static bool Meme(Process p, string exe) { try { return string.Equals(p.MainModule?.FileName, exe, StringComparison.OrdinalIgnoreCase); } catch (Exception e) when (e is System.ComponentModel.Win32Exception or InvalidOperationException) { return false; } }
    static T Parmi<T>(string exe, Func<List<Process>, T> f)
    {
        var tous = Process.GetProcessesByName(Path.GetFileNameWithoutExtension(exe)); try { return f([.. tous.Where(p => Meme(p, exe))]); } finally { foreach (var p in tous) p.Dispose(); }
    }
    public static bool Ouvert(string exe) => Parmi(exe, l => l.Count > 0);

    /// <summary>Ramène l'outil devant s'il est ouvert, le lance sinon. Rend « devant », « lance » ou « absent ».</summary>
    public static string Ouvrir(string role, string page)
    {
        var o = Outil(role); if (Trouver(role) is not { } exe) return "absent";
        if (page == "" && OperatingSystem.IsWindows() && Montrer(exe)) return "devant";
        if (page == "" && DateTime.UtcNow - lances.GetValueOrDefault(role) < TimeSpan.FromSeconds(8)) return "lance"; // il est en train de s'ouvrir
        var p = new ProcessStartInfo(exe) { UseShellExecute = false, WorkingDirectory = Path.GetDirectoryName(exe)! };
        if (page != "") { p.ArgumentList.Add("--page"); p.ArgumentList.Add(page); }
        foreach (var k in p.Environment.Keys.Where(k => k.StartsWith("ASTERHALL_", StringComparison.OrdinalIgnoreCase)).ToList()) p.Environment.Remove(k); // nos variables de redémarrage ne le regardent pas
        if (OperatingSystem.IsWindows()) AllowSetForegroundWindow(-1);
        try { Process.Start(p)?.Dispose(); } catch (System.ComponentModel.Win32Exception e) { throw new Refus("Windows n'a pas pu ouvrir " + o.Nom + ". (" + e.Message + ")"); }
        lances[role] = DateTime.UtcNow; return "lance";
    }

    static bool Montrer(string exe) => Parmi(exe, l =>
    {
        foreach (var p in l) { var h = p.MainWindowHandle; if (h == 0) continue; if (IsIconic(h)) ShowWindowAsync(h, 9); SetForegroundWindow(h); return true; }
        return false;
    });
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
    [DllImport("user32.dll")] static extern bool ShowWindowAsync(IntPtr h, int c);
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
    [DllImport("user32.dll")] static extern bool AllowSetForegroundWindow(int processus);
}
