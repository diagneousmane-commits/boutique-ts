import type { LignePanier, Produit, Resume } from "./types.ts";


// Modification du fonction ajouter au panier

export function ajouterAuPanier(panier: LignePanier[], produit: Produit): LignePanier[] {
  const quantite = quantiteDans(panier, produit.id);
  if (quantite >= produit.stock) {
    return panier; // ne rien faire si la quantité dépasse le stock
  }
    const existe = panier.some((ligne) => ligne.produit.id === produit.id
  );
   if (!existe) {
    return [...panier, { produit, quantite: 1 }];
  }

  return panier.map((ligne) =>ligne.produit.id === produit.id? { ...ligne, quantite: ligne.quantite + 1 }: ligne
  );
}


export function retirerDuPanier(panier: LignePanier[], idProduit: number): LignePanier[] {
  return panier.filter((ligne) => ligne.produit.id !== idProduit);
}

export function nombreArticles(panier: LignePanier[]): number {
  return panier.reduce((total, ligne) => total + ligne.quantite, 0);
}

export function totalPanier(panier: LignePanier[]): number {
  return panier.reduce((total, ligne) => total + ligne.produit.prix * ligne.quantite, 0);
}

// on cree un nouveau fonction qui retourner la quantité de ce produit dans le panier.
export function quantiteDans(panier: LignePanier[], idProduit: number): number {
  const ligne = panier.find((ligne) => ligne.produit.id === idProduit);
  return ligne ? ligne.quantite : 0;
}

// Ajout de la fonction de l'etape 13
export function changerQuantite(panier: LignePanier[],idProduit: number,ecart: number): LignePanier[] {
  return panier.map((ligne) => {
      if (ligne.produit.id !== idProduit) {
        return ligne;
      }
      const nouvelleQuantite = Math.min(ligne.produit.stock, ligne.quantite + ecart);
      return { ...ligne, quantite: nouvelleQuantite };
    })
    .filter((ligne) => ligne.quantite > 0);
}
// Ajout de la fonction de l'etape 15
export const CODE_PROMO = "TERANGA10";
export const TAUX_REMISE = 0.1; // 10%
export const SEUIL_LIVRAISON = 30000; // 30 000 CFA
export const FRAIS_LIVRAISON = 2000; // 2 000 CFA

export function codeValide(code: string): boolean {
  return code.trim().toUpperCase() === CODE_PROMO;
}

export function resumeCommande(panier: LignePanier[], code: string): Resume {
  const sousTotal = totalPanier(panier);
  if (sousTotal === 0) {
    return { sousTotal: 0, remise: 0, livraison: 0, total: 0 };
  }
  const remise = codeValide(code) ? Math.round(sousTotal * TAUX_REMISE) : 0;
  const apresRemise = sousTotal - remise;
  const livraison = apresRemise >= SEUIL_LIVRAISON ? 0 : FRAIS_LIVRAISON;
  const total = apresRemise + livraison;
  return { sousTotal, remise, livraison, total };
}

//  garder le panier après rechargement
