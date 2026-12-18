<#
.SYNOPSIS
  Rejoue un message d'un partenaire (entrepôt, transporteur, service de paiement) pour une commande Kipepeo.
.EXAMPLE
  .\Simuler-Partenaires.ps1 -Numero KIP-20261218-ABC123 -Evenement preparation-terminee
  .\Simuler-Partenaires.ps1 -Numero KIP-20261218-ABC123 -Evenement produits-indisponibles -ProduitIds 12
  .\Simuler-Partenaires.ps1 -Numero KIP-20261218-ABC123 -Evenement prise-en-charge-refusee
.NOTES
  Les messages sont rejouables : chaque appel est associé à la commande par son numéro et consigné
  dans la table MessagesPartenaires (GET /api/partenaires/messages?numero=...).
#>
param(
  [Parameter(Mandatory)][string]$Numero,
  [Parameter(Mandatory)][ValidateSet(
    'preparation-demarree','preparation-terminee','produits-indisponibles','colis-retourne',
    'prise-en-charge','prise-en-charge-refusee','expedie','echec-livraison','livre',
    'remboursement-effectue','delai-reponse-expire')][string]$Evenement,
  [int[]]$ProduitIds = @(),
  [string]$Transporteur,
  [string]$Api = 'http://localhost:5235/api'
)

$p = "$Api/partenaires"
switch ($Evenement) {
  'preparation-demarree'      { $url = "$p/entrepot/$Numero/preparation-demarree";  $body = $null }
  'preparation-terminee'      { $url = "$p/entrepot/$Numero/preparation-terminee";  $body = $null }
  'produits-indisponibles'    { $url = "$p/entrepot/$Numero/produits-indisponibles"; $body = @{ produitIds = $ProduitIds } }
  'colis-retourne'            { $url = "$p/entrepot/$Numero/colis-retourne";        $body = $null }
  'prise-en-charge'           { $url = "$p/transporteur/$Numero/prise-en-charge";   $body = @{ accepte = $true; transporteur = $Transporteur } }
  'prise-en-charge-refusee'   { $url = "$p/transporteur/$Numero/prise-en-charge";   $body = @{ accepte = $false; transporteur = $Transporteur } }
  'expedie'                   { $url = "$p/transporteur/$Numero/expedie";           $body = @{} }
  'echec-livraison'           { $url = "$p/transporteur/$Numero/echec-livraison";   $body = $null }
  'livre'                     { $url = "$p/transporteur/$Numero/livre";             $body = $null }
  'remboursement-effectue'    { $url = "$p/paiement/$Numero/remboursement-effectue"; $body = $null }
  'delai-reponse-expire'      { $url = "$p/delai-reponse-expire/$Numero";           $body = $null }
}

try {
  if ($null -ne $body) {
    $r = Invoke-RestMethod -Method Post $url -ContentType 'application/json' -Body ($body | ConvertTo-Json)
  } else {
    $r = Invoke-RestMethod -Method Post $url
  }
  Write-Host "OK  $Evenement -> statut=$($r.statut) suivi=$($r.numeroSuivi) actionRequise=$($r.actionRequise) remboursement=$($r.remboursement.statut)" -ForegroundColor Green
} catch {
  $msg = $_.ErrorDetails.Message
  Write-Host "ERREUR $Evenement : $msg" -ForegroundColor Red
}
