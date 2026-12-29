using System.Diagnostics;

namespace Asterhall;

/// <summary>Asterhall se met lui-même à jour, comme les autres outils de la suite.</summary>
static class MiseAJour
{
    public static readonly string[] Depots = ["asterhall"];
    public static string Version { get; } = typeof(MiseAJour).Assembly.GetName().Version!.ToString(3);

    public static async Task Installer(Action<long, long> avance)
    {
        var m = await Publication.Chercher(Depots, false);
        if (m == null || !Publication.PlusRecente(m.Version, Version)) throw new Refus("Tu as déjà la dernière version.");
        await Publication.Installer(m, @"^(Asterhall\.exe|LISEZMOI\.md|LICENCES-TIERS\.md|LICENSE)$", Environment.ProcessPath!, avance, ToutCharger);
    }

    /// <summary>L'application lit ses bibliothèques dans son propre fichier, au besoin : il faut les avoir toutes avant de le remplacer.</summary>
    static void ToutCharger()
    {
        var vus = new HashSet<string>(); var reste = new Queue<System.Reflection.Assembly>(AppDomain.CurrentDomain.GetAssemblies());
        while (reste.TryDequeue(out var a))
            foreach (var r in a.GetReferencedAssemblies())
                if (vus.Add(r.Name!)) try { reste.Enqueue(System.Reflection.Assembly.Load(r)); } catch (Exception e) when (e is IOException or BadImageFormatException) { } // bibliothèque retirée, car inutile
    }

    /// <summary>Lance la nouvelle version à la même adresse : la fenêtre ouverte n'a plus qu'à se recharger.</summary>
    public static void Relancer(int port, string cle, string[] args, bool propre)
    {
        var p = new ProcessStartInfo(Environment.ProcessPath!) { UseShellExecute = false };
        foreach (var a in args.Where((a, i) => a is not ("--port" or "--cle") && (i == 0 || args[i - 1] is not ("--port" or "--cle")))) p.ArgumentList.Add(a);
        // Notre fenêtre se ferme avec l'ancienne version : la nouvelle ouvre la sienne. Celle d'Edge reste et se recharge.
        if (!propre && !args.Contains("--sans-fenetre")) p.ArgumentList.Add("--sans-fenetre");
        p.ArgumentList.Add("--port"); p.ArgumentList.Add(port.ToString());
        p.Environment["ASTERHALL_CLE"] = cle; p.Environment["ASTERHALL_ATTENDRE"] = Environment.ProcessId.ToString();
        Process.Start(p)!.Dispose();
    }

    /// <summary>Au démarrage : attend la fin de l'ancienne version, puis efface ses fichiers.</summary>
    public static void Reprendre()
    {
        if (int.TryParse(Environment.GetEnvironmentVariable("ASTERHALL_ATTENDRE"), out int id))
            try { using var p = Process.GetProcessById(id); p.WaitForExit(15000); } catch (ArgumentException) { }
        _ = Task.Run(async () =>
        {
            for (int i = 0; i < 10; i++)
            {
                var l = Directory.GetFiles(AppContext.BaseDirectory, "*.ancien").ToList();
                foreach (var f in l) try { File.Delete(f); l = [.. l.Where(x => x != f)]; } catch (Exception e) when (e is IOException or UnauthorizedAccessException) { }
                if (l.Count == 0) return; await Task.Delay(1000);
            }
        });
    }
}
