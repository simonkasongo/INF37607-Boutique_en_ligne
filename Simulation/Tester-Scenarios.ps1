<#
.SYNOPSIS
  Teste automatiquement les principaux scénarios de bout en bout de l'API Kipepeo (l'API doit tourner).
  Utilise le compte démo et crée de vraies commandes (visibles ensuite dans le site et le simulateur).
.EXAMPLE
  .\Tester-Scenarios.ps1
#>
param([string]$Api = 'http://localhost:5235/api')

$ErrorActionPreference = 'Stop'
$ok = 0; $ko = 0
function Verifier($nom, $condition, $detail = '') {
  if ($condition) { $script:ok++; Write-Host "  [OK] $nom $detail" -ForegroundColor Green }
  else { $script:ko++; Write-Host "  [ECHEC] $nom $detail" -ForegroundColor Red }
}
function Appeler($methode, $chemin, $corps = $null, $hdr = @{}) {
  $p = @{ Method = $methode; Uri = "$Api$chemin"; Headers = $hdr; ContentType = 'application/json' }
  if ($null -ne $corps) { $p.Body = ($corps | ConvertTo-Json -Depth 6) }
  Invoke-RestMethod @p
}
function Code($scriptblock) {
  try { & $scriptblock | Out-Null; 200 } catch { [int]$_.Exception.Response.StatusCode }
}
function P($num, $evt, $extra = $null) {
  $u = switch ($evt) {
    'demarrer'   { "/partenaires/entrepot/$num/preparation-demarree" }
    'terminee'   { "/partenaires/entrepot/$num/preparation-terminee" }
    'indispo'    { "/partenaires/entrepot/$num/produits-indisponibles" }
    'retourne'   { "/partenaires/entrepot/$num/colis-retourne" }
    'pec'        { "/partenaires/transporteur/$num/prise-en-charge" }
    'expedie'    { "/partenaires/transporteur/$num/expedie" }
    'echec'      { "/partenaires/transporteur/$num/echec-livraison" }
    'livre'      { "/partenaires/transporteur/$num/livre" }
    'rembourse'  { "/partenaires/paiement/$num/remboursement-effectue" }
    'expire'     { "/partenaires/delai-reponse-expire/$num" }
  }
  Appeler 'Post' $u $extra
}

Write-Host "`n== Connexion (compte démo) ==" -ForegroundColor Cyan
$login = Appeler 'Post' '/auth/connexion' @{ courriel = 'kass0007@uqar.ca'; motDePasse = 'demo1234' }
$h = @{ Authorization = "Bearer $($login.token)" }
$adr = $login.client.adresses[0].id

# Produits stables (un par rayon) pour les tests
$prods = (Appeler 'Get' '/produits?taille=60').items | Where-Object { $_.stock -ge 10 } | Select-Object -First 3
function NouvelleCommande($mode, $produits) {
  Appeler 'Delete' '/panier' $null $h | Out-Null
  foreach ($pr in $produits) { Appeler 'Post' '/panier/lignes' @{ produitId = $pr.id; quantite = 1 } $h | Out-Null }
  Appeler 'Post' '/commandes/paiement' @{ adresseId = $adr; enregistrerAdresse = $false; modeLivraison = $mode;
    carte = @{ titulaire = 'Simon Kasongo'; numero = '4242 4242 4242 4242'; expiration = '12/29'; cvv = '123'; type = 'credit' } } $h
}

Write-Host "`n== S1 : parcours nominal (standard) jusqu'à la livraison ==" -ForegroundColor Cyan
$c = NouvelleCommande 'standard' $prods[0..1]
Verifier 'Commande confirmée' ($c.statut -eq 'Confirmee') $c.numero
$n = $c.numero
Verifier 'Panier vidé' ((Appeler 'Get' '/panier' $null $h).lignes.Count -eq 0)
P $n 'demarrer' | Out-Null
$r = P $n 'terminee'
$r = P $n 'pec' @{ accepte = $true; transporteur = 'Purolator' }
Verifier 'Numéro de suivi attribué' ($r.numeroSuivi -like 'TRK-*') $r.numeroSuivi
$r = P $n 'expedie' @{}
Verifier 'Expédiée avec date prévue' ($r.statut -eq 'Expediee' -and $r.dateLivraisonPrevue) 
$r = P $n 'livre'
Verifier 'Livrée' ($r.statut -eq 'Livree')
Verifier 'Dans l''historique' ((Appeler 'Get' '/commandes?portee=historique' $null $h) | Where-Object numero -eq $n)

Write-Host "`n== S2 : transporteur refuse puis accepte ==" -ForegroundColor Cyan
$c = NouvelleCommande 'express' $prods[0..0]; $n = $c.numero
P $n 'terminee' | Out-Null
P $n 'pec' @{ accepte = $false; transporteur = 'Purolator' } | Out-Null
$r = P $n 'pec' @{ accepte = $true; transporteur = 'Postes Canada' }
Verifier 'Autre transporteur accepté' ($r.transporteur -eq 'Postes Canada' -and $r.numeroSuivi)

Write-Host "`n== S3 : produit indisponible -> expédition partielle + remboursement ==" -ForegroundColor Cyan
$c = NouvelleCommande 'standard' $prods; $n = $c.numero
$r = P $n 'indispo' @{ produitIds = @($prods[2].id) }
Verifier 'Action requise + délai 24 h' ($r.actionRequise -and $r.delaiReponseJusqua)
$r = Appeler 'Post' "/commandes/$n/resolution" @{ choix = 'partielle' } $h
Verifier 'Remboursement partiel en cours' ($r.remboursement.statut -eq 'EnCours' -and $r.remboursement.montant -gt 0) "$($r.remboursement.montant) $"
$r = P $n 'rembourse'
Verifier 'Remboursement effectué' ($r.remboursement.statut -eq 'Effectue' -and $r.statut -ne 'Annulee')
$r = P $n 'terminee'
Verifier 'Préparation poursuivie (prête à expédier)' ($r.statut -eq 'EnPreparation')

Write-Host "`n== S4 : produit indisponible -> annulation complète ==" -ForegroundColor Cyan
$c = NouvelleCommande 'standard' $prods[0..1]; $n = $c.numero
P $n 'indispo' @{ produitIds = @($prods[0].id) } | Out-Null
$r = Appeler 'Post' "/commandes/$n/resolution" @{ choix = 'annulation' } $h
Verifier 'Remboursement total en cours' ($r.remboursement.montant -eq $c.total -and $r.resolution -eq 'Annulation')
$r = P $n 'rembourse'
Verifier 'Commande annulée après remboursement' ($r.statut -eq 'Annulee')

Write-Host "`n== S5 : aucune réponse du client en 24 h ==" -ForegroundColor Cyan
$c = NouvelleCommande 'standard' $prods[0..0]; $n = $c.numero
P $n 'indispo' @{ produitIds = @($prods[0].id) } | Out-Null
$r = P $n 'expire'
Verifier 'Annulation automatique + remboursement total' ($r.resolution -eq 'Annulation' -and $r.remboursement.montant -eq $c.total)

Write-Host "`n== S6 : échec de livraison x2 -> colis retourné -> remboursement ==" -ForegroundColor Cyan
$c = NouvelleCommande 'standard' $prods[0..0]; $n = $c.numero
P $n 'terminee' | Out-Null; P $n 'pec' @{ accepte = $true } | Out-Null; P $n 'expedie' @{} | Out-Null
P $n 'echec' | Out-Null
$r = P $n 'echec'
Verifier 'Deux tentatives échouées' ($r.statut -eq 'Expediee')
$r = P $n 'retourne'
Verifier 'Annulation + remboursement total' ($r.resolution -eq 'Annulation' -and $r.remboursement.statut -eq 'EnCours')
$r = P $n 'rembourse'
Verifier 'Annulée' ($r.statut -eq 'Annulee')

Write-Host "`n== S7 : paiement refusé / stock / sécurité ==" -ForegroundColor Cyan
Appeler 'Delete' '/panier' $null $h | Out-Null
Appeler 'Post' '/panier/lignes' @{ produitId = $prods[0].id; quantite = 1 } $h | Out-Null
$carteRefusee = @{ adresseId = $adr; modeLivraison = 'standard'; carte = @{ titulaire = 'X'; numero = '4000 0000 0000 0002'; expiration = '12/29'; cvv = '123'; type = 'credit' } }
Verifier 'Carte refusée -> HTTP 402' ((Code { Appeler 'Post' '/commandes/paiement' $carteRefusee $h }) -eq 402)
Verifier 'Panier conservé après refus' ((Appeler 'Get' '/panier' $null $h).lignes.Count -eq 1)
Verifier 'Carte invalide (Luhn) -> HTTP 400' ((Code { $x = $carteRefusee.Clone(); $x.carte = @{ titulaire = 'X'; numero = '1234 5678 9012 3456'; expiration = '12/29'; cvv = '123'; type = 'credit' }; Appeler 'Post' '/commandes/paiement' $x $h }) -eq 400)
Verifier 'Route protégée sans jeton -> HTTP 401' ((Code { Appeler 'Get' '/panier' }) -eq 401)
Appeler 'Delete' '/panier' $null $h | Out-Null
Verifier 'Panier vide : récapitulatif refusé -> HTTP 400' ((Code { Appeler 'Post' '/commandes/recapitulatif' @{ adresseId = $adr; modeLivraison = 'standard' } $h }) -eq 400)

Write-Host "`n== S8 : courriel unique ==" -ForegroundColor Cyan
Verifier 'Courriel déjà utilisé -> HTTP 409' ((Code { Appeler 'Post' '/auth/inscription' @{ nom = 'Autre'; courriel = 'kass0007@uqar.ca'; motDePasse = 'abcdef'; telephone = '418'; adresse = @{ rue = '1 rue A'; ville = 'Levis'; codePostal = 'G6V 1A1' } } }) -eq 409)

Write-Host "`n== Résumé : $ok réussis, $ko échecs ==" -ForegroundColor Cyan
if ($ko -gt 0) { exit 1 }
