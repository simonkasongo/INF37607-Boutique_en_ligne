using Core.Dtos;
using Core.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Serveur.Controllers;

[Route("api/auth")]
public class AuthController : ApiControllerBase
{
    private readonly AuthService _auth;
    public AuthController(AuthService auth) => _auth = auth;

    [HttpPost("inscription")]
    public async Task<ActionResult> Inscription([FromBody] InscriptionDto dto, CancellationToken ct) =>
        Traduire(await _auth.InscrireAsync(dto, ct), StatusCodes.Status201Created);

    [HttpPost("connexion")]
    public async Task<ActionResult> Connexion([FromBody] ConnexionDto dto, CancellationToken ct) =>
        Traduire(await _auth.ConnecterAsync(dto, ct));
}

[Authorize]
[Route("api/profil")]
public class ProfilController : ApiControllerBase
{
    private readonly ProfilService _profil;
    public ProfilController(ProfilService profil) => _profil = profil;

    [HttpGet]
    public async Task<ActionResult> Consulter(CancellationToken ct) =>
        Traduire(await _profil.ConsulterAsync(ClientId, ct));

    [HttpPut]
    public async Task<ActionResult> Modifier([FromBody] ModificationProfilDto dto, CancellationToken ct) =>
        Traduire(await _profil.ModifierAsync(ClientId, dto, ct));

    [HttpGet("adresses")]
    public async Task<ActionResult> ListerAdresses(CancellationToken ct) =>
        Traduire(await _profil.ListerAdressesAsync(ClientId, ct));

    [HttpPost("adresses")]
    public async Task<ActionResult> AjouterAdresse([FromBody] AdresseModification dto, CancellationToken ct) =>
        Traduire(await _profil.AjouterAdresseAsync(ClientId, dto, ct), StatusCodes.Status201Created);

    [HttpPut("adresses/{id:int}")]
    public async Task<ActionResult> ModifierAdresse(int id, [FromBody] AdresseModification dto, CancellationToken ct) =>
        Traduire(await _profil.ModifierAdresseAsync(ClientId, id, dto, ct));

    [HttpDelete("adresses/{id:int}")]
    public async Task<ActionResult> SupprimerAdresse(int id, CancellationToken ct) =>
        Traduire(await _profil.SupprimerAdresseAsync(ClientId, id, ct), StatusCodes.Status204NoContent);
}
