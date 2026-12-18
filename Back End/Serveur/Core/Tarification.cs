using Core.Entities;

namespace Core;

public readonly record struct Montants(decimal SousTotal, decimal Tps, decimal Tvq, decimal FraisLivraison)
{
    public decimal Taxes => Tps + Tvq;
    public decimal TotalAvantLivraison => SousTotal + Tps + Tvq;
    public decimal Total => TotalAvantLivraison + FraisLivraison;
}

/// <summary>Règles de tarification : taxes (TPS 5 % + TVQ 9,975 %) et frais de livraison.</summary>
public static class Tarification
{
    public const decimal TauxTps = 0.05m;
    public const decimal TauxTvq = 0.09975m;
    public const decimal FraisStandard = 8m;
    public const decimal FraisExpress = 15m;

    public static decimal Frais(ModeLivraison mode) => mode == ModeLivraison.Express ? FraisExpress : FraisStandard;

    public static (int min, int max) DelaiJoursOuvrables(ModeLivraison mode) => mode == ModeLivraison.Express ? (1, 2) : (3, 5);

    public static string LibelleDelai(ModeLivraison mode)
    {
        var (min, max) = DelaiJoursOuvrables(mode);
        return $"{min} à {max} jours ouvrables";
    }

    public static string LibelleMode(ModeLivraison mode) => mode == ModeLivraison.Express ? "Livraison express" : "Livraison standard";

    public static Montants Calculer(decimal sousTotal, ModeLivraison? mode)
    {
        sousTotal = Math.Round(sousTotal, 2);
        return new Montants(
            sousTotal,
            Math.Round(sousTotal * TauxTps, 2, MidpointRounding.AwayFromZero),
            Math.Round(sousTotal * TauxTvq, 2, MidpointRounding.AwayFromZero),
            mode is null ? 0m : Frais(mode.Value));
    }

    public static decimal MontantAvecTaxes(decimal montantHorsTaxes)
    {
        var m = Calculer(montantHorsTaxes, null);
        return m.TotalAvantLivraison;
    }

    public static DateTime AjouterJoursOuvrables(DateTime depuis, int jours)
    {
        var d = depuis;
        while (jours > 0)
        {
            d = d.AddDays(1);
            if (d.DayOfWeek is not (DayOfWeek.Saturday or DayOfWeek.Sunday)) jours--;
        }
        return d;
    }
}
