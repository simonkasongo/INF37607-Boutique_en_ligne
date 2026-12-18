using Core.Interfaces;
using Core.Services;
using Infrastructure.Data;
using Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using SharedKernel.Interfaces;

namespace Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration config, string contentRootPath)
    {
        var connStr = config.GetConnectionString("DefaultConnection")
            ?? "Server=(localdb)\\MSSQLLocalDB;Database=KipepeoDb;Trusted_Connection=True;TrustServerCertificate=True;";

        services.AddDbContext<KipepeoDbContext>(opt => opt.UseSqlServer(connStr));

        // Dépôts génériques (SharedKernel -> Infrastructure)
        services.AddScoped(typeof(IAsyncRepository<>), typeof(EfRepository<>));
        services.AddScoped(typeof(IRepository<>), typeof(EfRepository<>));

        // Options
        var jwtOptions = config.GetSection("Jwt").Get<JwtOptions>() ?? new JwtOptions();
        var dossiersOptions = config.GetSection("Dossiers").Get<DossiersOptions>() ?? new DossiersOptions();
        var parametresTraitement = config.GetSection("Traitement").Get<ParametresTraitement>() ?? new ParametresTraitement();

        services.AddSingleton(jwtOptions);
        services.AddSingleton(dossiersOptions);
        services.AddSingleton(parametresTraitement);
        services.AddSingleton(TimeProvider.System);

        // Services d'infrastructure
        services.AddSingleton<IPasswordHasher, Pbkdf2PasswordHasher>();
        services.AddSingleton<ITokenGenerator, JwtTokenGenerator>();
        services.AddSingleton<IPaymentService, SimulatedPaymentService>();
        services.AddSingleton<IEmailService>(_ => new FileEmailService(dossiersOptions, contentRootPath));
        services.AddSingleton<IPublicationXmlService>(_ => new FileXmlPublicationService(dossiersOptions, contentRootPath));

        // Services applicatifs (Core)
        services.AddScoped<AuthService>();
        services.AddScoped<ProfilService>();
        services.AddScoped<CatalogueService>();
        services.AddScoped<PanierService>();
        services.AddScoped<JournalPartenaires>();
        services.AddScoped<CommandeService>();
        services.AddScoped<ProcessusPartenaireService>();

        // Vérification périodique du délai de 24 h pour les produits indisponibles
        services.AddHostedService<DelaiReponseWorker>();

        return services;
    }
}

/// <summary>Tâche de fond qui annule automatiquement les commandes dont le délai de réponse de 24 h est dépassé.</summary>
public class DelaiReponseWorker : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<DelaiReponseWorker> _log;

    public DelaiReponseWorker(IServiceScopeFactory scopeFactory, ILogger<DelaiReponseWorker> log)
    {
        _scopeFactory = scopeFactory;
        _log = log;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await Task.Delay(TimeSpan.FromMinutes(1), stoppingToken);
                using var scope = _scopeFactory.CreateScope();
                var svc = scope.ServiceProvider.GetRequiredService<ProcessusPartenaireService>();
                var nb = await svc.TraiterDelaisExpiresAsync(stoppingToken);
                if (nb > 0) _log.LogInformation("{Nb} commande(s) annulée(s) automatiquement (délai 24 h expiré).", nb);
            }
            catch (OperationCanceledException) { break; }
            catch (Exception e) { _log.LogWarning(e, "Erreur lors de la vérification des délais expirés."); }
        }
    }
}
