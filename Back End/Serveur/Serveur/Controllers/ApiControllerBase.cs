using System.Security.Claims;
using Core;
using Microsoft.AspNetCore.Mvc;

namespace Serveur.Controllers;

/// <summary>Classe de base des contrôleurs : extraction de l'identité client et traduction des Resultat&lt;T&gt; en réponses HTTP.</summary>
[ApiController]
public abstract class ApiControllerBase : ControllerBase
{
    protected int ClientId =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)
                  ?? User.FindFirstValue("sub")
                  ?? throw new UnauthorizedAccessException("Identité client absente du jeton."));

    protected ActionResult Traduire<T>(Resultat<T> resultat, int statusSucces = StatusCodes.Status200OK)
    {
        if (resultat.Succes)
        {
            if (statusSucces == StatusCodes.Status204NoContent) return NoContent();
            return StatusCode(statusSucces, resultat.Valeur);
        }

        var err = resultat.Erreur!;
        var corps = new
        {
            message = err.Message,
            erreurs = err.Erreurs,
            articlesACorriger = err.Donnees
        };

        return err.Type switch
        {
            TypeErreur.Validation => BadRequest(corps),
            TypeErreur.NonAutorise => Unauthorized(corps),
            TypeErreur.PaiementRefuse => StatusCode(StatusCodes.Status402PaymentRequired, corps),
            TypeErreur.NonTrouve => NotFound(corps),
            TypeErreur.Conflit => Conflict(corps),
            _ => BadRequest(corps)
        };
    }
}
