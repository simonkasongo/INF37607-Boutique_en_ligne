using Core.Dtos;
using Core.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Serveur.Controllers;

[Route("api")]
public class CatalogueController : ApiControllerBase
{
    private readonly CatalogueService _catalogue;
    public CatalogueController(CatalogueService catalogue) => _catalogue = catalogue;

    [HttpGet("categories")]
    public async Task<ActionResult<IReadOnlyList<CategorieDto>>> Categories(CancellationToken ct) =>
        Ok(await _catalogue.ListerCategoriesAsync(ct));

    [HttpGet("produits")]
    public async Task<ActionResult<PagedProduits>> Produits(
        [FromQuery] string? q,
        [FromQuery] string? categorie,
        [FromQuery] string? sousCategorie,
        [FromQuery] string? tri,
        [FromQuery] int page = 1,
        [FromQuery] int taille = 24,
        CancellationToken ct = default) =>
        Ok(await _catalogue.RechercherAsync(q, categorie, sousCategorie, tri, page, taille, ct));

    [HttpGet("produits/{id:int}")]
    public async Task<ActionResult> Produit(int id, CancellationToken ct) =>
        Traduire(await _catalogue.ObtenirAsync(id, ct));
}

[Authorize]
[Route("api/panier")]
public class PanierController : ApiControllerBase
{
    private readonly PanierService _panier;
    public PanierController(PanierService panier) => _panier = panier;

    [HttpGet]
    public async Task<ActionResult<PanierDto>> Consulter(CancellationToken ct) =>
        Ok(await _panier.ConsulterAsync(ClientId, ct));

    [HttpPost("lignes")]
    public async Task<ActionResult> Ajouter([FromBody] LignePanierSaisie dto, CancellationToken ct) =>
        Traduire(await _panier.AjouterAsync(ClientId, dto, ct));

    [HttpPut("lignes/{produitId:int}")]
    public async Task<ActionResult> ModifierQuantite(int produitId, [FromBody] QuantiteDto dto, CancellationToken ct) =>
        Traduire(await _panier.ModifierQuantiteAsync(ClientId, produitId, dto.Quantite, ct));

    [HttpDelete("lignes/{produitId:int}")]
    public async Task<ActionResult> Retirer(int produitId, CancellationToken ct) =>
        Traduire(await _panier.RetirerAsync(ClientId, produitId, ct));

    [HttpDelete]
    public async Task<ActionResult<PanierDto>> Vider(CancellationToken ct) =>
        Ok(await _panier.ViderAsync(ClientId, ct));

    [HttpPost("fusion")]
    public async Task<ActionResult<PanierDto>> Fusionner([FromBody] FusionPanierDto dto, CancellationToken ct) =>
        Ok(await _panier.FusionnerAsync(ClientId, dto, ct));
}
