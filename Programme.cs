using System.Collections.Concurrent;
using System.Diagnostics;
using System.IO.Compression;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Threading.Channels;
using Asterhall;

MiseAJour.Reprendre();
string? Option(string n) { int i = Array.IndexOf(args, n); return i >= 0 && i + 1 < args.Length ? args[i + 1] : null; }

// « --page profil » : un autre outil peut ouvrir Asterhall sur une page précise. S'il est déjà ouvert, il la reçoit et passe devant.
string page = Reglages.Page(Option("--page"));
if (!Reglages.Premier())
{
    if (OperatingSystem.IsWindows()) AllowSetForegroundWindow(-1);
    try { Reglages.Demander(page); } catch (Exception e) when (e is IOException or UnauthorizedAccessException) { }
    return;
}
Liaison.Noter(); Publication.Nettoyer();
Jeu.DossierChoisi = Option("--jeu"); Jeu.SteamChoisi = Option("--steam"); Personnage.DossierChoisi = Option("--sauvegardes");
string cle = Option("--cle") ?? (Environment.GetEnvironmentVariable("ASTERHALL_CLE") is { Length: >= 20 } k0 ? k0 : null) ?? Convert.ToHexString(RandomNumberGenerator.GetBytes(24));
var verrou = new object();

// --- Petit serveur, joignable depuis ce PC seulement ---------------------------
var b = WebApplication.CreateSlimBuilder(new WebApplicationOptions { Args = [] });
b.Logging.ClearProviders();
b.WebHost.ConfigureKestrel(k => { k.Listen(System.Net.IPAddress.Loopback, int.Parse(Option("--port") ?? "0")); k.Limits.MaxRequestBodySize = 4 << 20; });
var app = b.Build();
DateTime vu = DateTime.UtcNow; bool propre = false; // propre : Asterhall a sa propre fenêtre
var pages = new ConcurrentDictionary<int, Channel<string>>(); int numero = 0;
void Dire(JsonObject o) { string t = o.ToJsonString(); foreach (var c in pages.Values) c.Writer.TryWrite(t); }

app.Use(async (x, suite) =>
{
    // Une page web ouverte ailleurs ne doit pas pouvoir parler à Asterhall : adresse exacte, et clé secrète pour toute donnée.
    var h = x.Request.Host; vu = DateTime.UtcNow;
    if (h.Host != "127.0.0.1" || h.Port != x.Connection.LocalPort) { x.Response.StatusCode = 403; return; }
    if (x.Request.Path.StartsWithSegments("/api") && !CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes((string?)x.Request.Headers["X-Cle"] ?? ""), Encoding.UTF8.GetBytes(cle))) { x.Response.StatusCode = 403; return; }
    x.Response.Headers.ContentSecurityPolicy = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
    x.Response.Headers.XContentTypeOptions = "nosniff"; x.Response.Headers["Referrer-Policy"] = "no-referrer"; x.Response.Headers.CacheControl = "no-store";
    try { await suite(); }
    catch (Exception e) when (!x.Response.HasStarted)
    {
        x.Response.StatusCode = 409; x.Response.ContentType = "application/json; charset=utf-8";
        await x.Response.WriteAsync(new JsonObject { ["erreur"] = e switch { Refus => e.Message, IOException or UnauthorizedAccessException => "Windows a refusé l'accès à un fichier. (" + e.Message + ")", _ => "Demande incomprise. (" + e.Message + ")" } }.ToJsonString());
    }
});
static IResult Json(JsonNode? n) => Results.Text(n?.ToJsonString() ?? "{}", "application/json", Encoding.UTF8);
static async Task<JsonObject> Lu(HttpRequest r) => await JsonNode.ParseAsync(r.Body) as JsonObject ?? throw new Refus("Demande incomprise.");
static string T(JsonObject o, string k) => Reglages.Texte(o, k) ?? "";

JsonObject Etat()
{
    var outils = new JsonArray();
    foreach (var o in Liaison.Outils) { string? exe = Liaison.Trouver(o.Role); outils.Add(new JsonObject { ["role"] = o.Role, ["present"] = exe != null, ["version"] = exe == null ? "" : Liaison.VersionDe(exe), ["ici"] = exe != null && Installation.Ici(o, exe) }); }
    lock (verrou) return new()
    {
        ["version"] = MiseAJour.Version, ["reglages"] = Reglages.Lire(), ["profil"] = Profil.Lire(), ["personnage"] = Personnage.Dernier(), ["outils"] = outils, ["mods"] = Mods.Etat(),
        ["jeu"] = new JsonObject { ["dossier"] = Jeu.Dossier(), ["ouvert"] = Jeu.Ouvert() },
    };
}
app.MapGet("/api/ici", () => Json(new JsonObject { ["actuelle"] = MiseAJour.Version }));
app.MapGet("/api/etat", () => Json(Etat()));
app.MapPost("/api/reglages", async (HttpRequest r) => { var q = await Lu(r); lock (verrou) { Reglages.Changer(T(q, "nom"), T(q, "valeur")); return Json(Reglages.Lire()); } });
app.MapPost("/api/profil", async (HttpRequest r) => { var q = await Lu(r); lock (verrou) return Json(Profil.Changer(q)); });
app.MapGet("/api/avatar", () => Profil.Avatar() is { } i ? Results.Bytes(i, "image/png") : Results.NoContent());

// Les versions publiées de toute la suite, demandées à GitHub en même temps. Un outil injoignable n'empêche pas de voir les autres.
app.MapPost("/api/versions", async (HttpRequest r) =>
{
    bool neuf = (await Lu(r))["neuf"]?.GetValue<bool>() == true; string erreur = ""; var l = new JsonObject();
    var tous = Liaison.Outils.Select(o => (o.Role, o.Depots)).Append(("launcher", MiseAJour.Depots)).Select(async x => { try { return (x.Item1, V: await Publication.Chercher(x.Item2, neuf)); } catch (Refus e) { erreur = e.Message; return (x.Item1, V: null); } });
    foreach (var (role, v) in await Task.WhenAll(tous)) if (v != null) l[role] = new JsonObject { ["version"] = v.Version, ["notes"] = v.Notes, ["date"] = v.Date, ["taille"] = v.Taille };
    return Json(new JsonObject { ["erreur"] = erreur, ["versions"] = l });
});
Action<long, long> Avance(string role) => (n, t) => Dire(new() { ["genre"] = "avance", ["role"] = role, ["recu"] = n, ["total"] = t });
app.MapPost("/api/installer", async (HttpContext x) =>
{
    string role = T(await Lu(x.Request), "role");
    if (role != "launcher") { await Installation.Installer(role, Avance(role)); return Json(Etat()); }
    await MiseAJour.Installer(Avance(role)); MiseAJour.Relancer(x.Connection.LocalPort, cle, args, propre);
    _ = Task.Run(async () => { await Task.Delay(700); Environment.Exit(0); }); return Json(new JsonObject());
});
app.MapPost("/api/retirer", async (HttpRequest r) => { string role = T(await Lu(r), "role"); lock (verrou) Installation.Retirer(role); return Json(Etat()); });
app.MapPost("/api/ouvrir", async (HttpRequest r) =>
{
    var q = await Lu(r); string p = T(q, "page"); if (p != "" && !System.Text.RegularExpressions.Regex.IsMatch(p, "^[A-Za-z0-9-]{1,40}(/[a-z0-9-]{1,40})?$")) throw new Refus("Page inconnue.");
    lock (verrou) return Json(new JsonObject { ["etat"] = Liaison.Ouvrir(T(q, "role"), p) });
});
app.MapPost("/api/dossier", async (HttpRequest r) =>
{
    string role = T(await Lu(r), "role"); string d = role == "jeu" ? Jeu.Dossier() ?? throw new Refus("Le dossier de No Man's Sky est introuvable.") : Path.GetDirectoryName(Liaison.Trouver(role) ?? throw new Refus(Liaison.Outil(role).Nom + " n'est plus à sa place."))!;
    if (OperatingSystem.IsWindows()) Process.Start(new ProcessStartInfo("explorer.exe") { ArgumentList = { d } })?.Dispose(); return Json(new JsonObject());
});
app.MapPost("/api/jouer", () => { Jeu.Lancer(); return Json(new JsonObject()); });
app.MapPost("/api/mod", async (HttpRequest r) => { var q = await Lu(r); if (T(q, "action") == "retirer") Mods.Retirer(T(q, "id")); else if (T(q, "action") == "remplacer") Mods.Remplacer(T(q, "id")); else Mods.Installer(T(q, "id")); return Json(Etat()); });

// La page garde cette connexion ouverte : elle y reçoit les pages demandées, l'avancée des téléchargements et les avatars envoyés par Starwright. Asterhall s'arrête quand elle se ferme.
app.MapGet("/api/presence", async (HttpContext x) =>
{
    int n = Interlocked.Increment(ref numero); var c = Channel.CreateUnbounded<string>(); pages[n] = c;
    try
    {
        await x.Response.WriteAsync("\n"); await x.Response.Body.FlushAsync();
        await foreach (var p in c.Reader.ReadAllAsync(x.RequestAborted)) { await x.Response.WriteAsync(p + "\n"); await x.Response.Body.FlushAsync(); }
    }
    catch (OperationCanceledException) { }
    finally { pages.TryRemove(n, out _); vu = DateTime.UtcNow; }
});
_ = Task.Run(async () =>
{
    while (true)
    {
        await Task.Delay(300);
        lock (verrou) if (Profil.Recevoir()) Dire(new() { ["genre"] = "avatar" });
        if (Reglages.Prendre() is not { } p) continue;
        if (p != "") Dire(new() { ["genre"] = "page", ["page"] = p });
#if FENETRE
        if (OperatingSystem.IsWindows()) Fenetre.Devant();
#endif
    }
});

// Les modèles 3D des portraits, dans leur propre archive.
app.MapGet("/perso/{nom}", (string nom) =>
{
    using var z = new ZipArchive(typeof(Jeu).Assembly.GetManifestResourceStream("portraits.zip")!); if (z.GetEntry(nom) is not { } e) return Results.NotFound();
    var m = new MemoryStream(); using (var s = e.Open()) s.CopyTo(m); return Results.Bytes(m.ToArray(), Type(nom));
});
static string Type(string p) => Path.GetExtension(p) switch { ".html" => "text/html; charset=utf-8", ".js" => "text/javascript; charset=utf-8", ".css" => "text/css; charset=utf-8", ".json" => "application/json", ".webp" => "image/webp", ".svg" => "image/svg+xml", ".ico" => "image/x-icon", ".woff2" => "font/woff2", _ => "application/octet-stream" };
app.MapGet("/{**p}", (string? p) =>
{
    p = string.IsNullOrEmpty(p) ? "index.html" : p; Stream? s = typeof(Jeu).Assembly.GetManifestResourceStream("ui/" + p);
    return s == null ? Results.NotFound() : Results.Stream(s, Type(p));
});

app.Start();
string adresse = app.Urls.First() + "/#" + cle + (page == "" ? "" : "," + page);
bool FenetrePropre()
{
#if FENETRE
    if (!args.Contains("--edge")) propre = Fenetre.Ouvrir(adresse, app.Lifetime.StopApplication);
#endif
    return propre;
}
if (args.Contains("--sans-fenetre")) Console.WriteLine(adresse); else if (!FenetrePropre()) FenetreEdge(adresse);
if (!propre && !args.Contains("--rester")) _ = Task.Run(async () => { while (true) { await Task.Delay(2000); if (pages.IsEmpty && DateTime.UtcNow - vu > TimeSpan.FromSeconds(20)) app.Lifetime.StopApplication(); } });
app.WaitForShutdown();

[DllImport("user32.dll")] static extern bool AllowSetForegroundWindow(int processus);
// Sans WebView2, on passe par Edge : il est présent sur tout Windows récent et sait ouvrir une page dans une fenêtre simple, sans barre d'adresse.
static void FenetreEdge(string url)
{
    foreach (var d in new[] { Environment.SpecialFolder.ProgramFilesX86, Environment.SpecialFolder.ProgramFiles })
    {
        string e = Path.Combine(Environment.GetFolderPath(d), "Microsoft", "Edge", "Application", "msedge.exe");
        if (File.Exists(e)) { Process.Start(new ProcessStartInfo(e) { ArgumentList = { "--app=" + url, "--window-size=1280,860" }, UseShellExecute = false }); return; }
    }
    Process.Start(new ProcessStartInfo(url) { UseShellExecute = true });
}
