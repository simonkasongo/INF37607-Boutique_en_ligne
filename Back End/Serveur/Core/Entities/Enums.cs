namespace Core.Entities;

public enum StatutCommande { Confirmee = 0, EnPreparation = 1, Expediee = 2, Livree = 3, Annulee = 4 }

public enum ModeLivraison { Standard = 0, Express = 1 }

public enum StatutRemboursement { EnCours = 0, Effectue = 1 }

public enum ResolutionIndisponibilite { Partielle = 1, Annulation = 2 }

public enum Partenaire { Entrepot = 0, Transporteur = 1, ServicePaiement = 2, Systeme = 3 }

public enum DirectionMessage { Entrant = 0, Sortant = 1 }
