using Core.Dtos;
using Core.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Serveur.Controllers;

[Authorize]
[Route("api/commandes")]
public class CommandesController : ApiControllerBase
{
    private readonly CommandeService _commandes;
    public CommandesController(CommandeService commandes) => _commandes = commandes;

    [HttpPost("recapitulatif")]
    public async Task<ActionResult> Recapitulatif([FromBody] DonneesCommande dto, CancellationToken ct) =>
        Traduire(await _commandes.ObtenirRecapitulatifAsync(ClientId, dto, ct));

    [HttpPost("paiement")]
    public async Task<ActionResult> Payer([FromBody] PaiementDto dto, CancellationToken ct) =>
        Traduire(await _commandes.PayerAsync(ClientId, dto, ct), StatusCodes.Status201Created);

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<CommandeDto>>> Lister([FromQuery] string? portee, CancellationToken ct) =>
        Ok(await _commandes.ListerAsync(ClientId, portee, ct));

    [HttpGet("{numero}")]
    public async Task<ActionResult> Obtenir(string numero, CancellationToken ct) =>
        Traduire(await _commandes.ObtenirAsync(ClientId, numero, ct));

    [HttpPost("{numero}/resolution")]
    public async Task<ActionResult> Resolution(string numero, [FromBody] ResolutionDto dto, CancellationToken ct) =>
        Traduire(await _commandes.RepondreIndisponibiliteAsync(ClientId, numero, dto.Choix, ct));
}

/// <summary>Simulateur de partenaires externes (entrepôt, transporteur, service de paiement) – sans authentification pour démonstration.</summary>
[Route("api/partenaires")]
public class PartenairesController : ApiControllerBase
{
    private readonly ProcessusPartenaireService _proc;
    public PartenairesController(ProcessusPartenaireService proc) => _proc = proc;

    [HttpGet("commandes")]
    public async Task<ActionResult> ListerCommandes(CancellationToken ct) =>
        Ok(await _proc.ListerCommandesAsync(ct));

    [HttpGet("messages")]
    public async Task<ActionResult> ListerMessages([FromQuery] string? numero, CancellationToken ct) =>
        Ok(await _proc.ListerMessagesAsync(numero, ct));

    [HttpGet("courriels")]
    public async Task<ActionResult> ListerCourriels(CancellationToken ct) =>
        Ok(await _proc.ListerCourrielsAsync(ct));

    // --- Entrepôt ---
    [HttpPost("entrepot/{numero}/preparation-demarree")]
    public async Task<ActionResult> PreparationDemarree(string numero, CancellationToken ct) =>
        Traduire(await _proc.DemarrerPreparationAsync(numero, ct));

    [HttpPost("entrepot/{numero}/preparation-terminee")]
    public async Task<ActionResult> PreparationTerminee(string numero, CancellationToken ct) =>
        Traduire(await _proc.TerminerPreparationAsync(numero, ct));

    [HttpPost("entrepot/{numero}/produits-indisponibles")]
    public async Task<ActionResult> ProduitsIndisponibles(string numero, [FromBody] ProduitsIndisponiblesDto dto, CancellationToken ct) =>
        Traduire(await _proc.SignalerProduitsIndisponiblesAsync(numero, dto.ProduitIds, ct));

    [HttpPost("entrepot/{numero}/colis-retourne")]
    public async Task<ActionResult> ColisRetourne(string numero, CancellationToken ct) =>
        Traduire(await _proc.EnregistrerColisRetourneAsync(numero, ct));

    // --- Transporteur ---
    [HttpPost("transporteur/{numero}/prise-en-charge")]
    public async Task<ActionResult> PriseEnCharge(string numero, [FromBody] PriseEnChargeDto dto, CancellationToken ct) =>
        Traduire(await _proc.TraiterPriseEnChargeAsync(numero, dto, ct));

    [HttpPost("transporteur/{numero}/expedie")]
    public async Task<ActionResult> Expedie(string numero, [FromBody] ExpeditionDto? dto, CancellationToken ct) =>
        Traduire(await _proc.EnregistrerExpeditionAsync(numero, dto?.DateLivraisonPrevue, ct));

    [HttpPost("transporteur/{numero}/echec-livraison")]
    public async Task<ActionResult> EchecLivraison(string numero, CancellationToken ct) =>
        Traduire(await _proc.EnregistrerEchecLivraisonAsync(numero, ct));

    [HttpPost("transporteur/{numero}/livre")]
    public async Task<ActionResult> Livre(string numero, CancellationToken ct) =>
        Traduire(await _proc.EnregistrerLivraisonAsync(numero, ct));

    // --- Service de paiement ---
    [HttpPost("paiement/{numero}/remboursement-effectue")]
    public async Task<ActionResult> RemboursementEffectue(string numero, CancellationToken ct) =>
        Traduire(await _proc.ConfirmerRemboursementAsync(numero, ct));

    // --- Délai 24 h expiré ---
    [HttpPost("delai-reponse-expire/{numero}")]
    public async Task<ActionResult> DelaiReponseExpire(string numero, CancellationToken ct) =>
        Traduire(await _proc.ExpirerDelaiReponseAsync(numero, ct));
}
