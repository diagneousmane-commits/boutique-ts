
import type { LignePanier, Produit, Tri } from "./types.ts";

const formateur = new Intl.NumberFormat("fr-SN", {
  style: "currency",
  currency: "XOF"
});

export function formatPrix(montant: number): string {
  return formateur.format(montant);
}

export function estTri(valeur: string): valeur is Tri {
  return (valeur === "aucun" || valeur === "prix-croissant" || valeur === "prix-decroissant" ||valeur === "nom");
}

export function trierProduits( produits: Produit[],tri: Tri): Produit[] {
  switch (tri) {
    case "aucun":
      return produits.toSorted((a, b) => a.id - b.id);

    case "prix-croissant":
      return produits.toSorted((a, b) => a.prix - b.prix);

    case "prix-decroissant":
      return produits.toSorted((a, b) => b.prix - a.prix);

    case "nom":
      return produits.toSorted((a, b) =>
        a.nom.localeCompare(b.nom, "fr-SN")
      );
  }
}

// Garder le panier après rechargement

export function panierVersTexte(
  panier: LignePanier[]
): string {
  const donnees = panier.map((ligne) => ({
    id: ligne.produit.id,
    quantite: ligne.quantite
  }));

  return JSON.stringify(donnees);
}

export function texteVersPanier(
  texte: string | null,
  catalogue: Produit[]
): LignePanier[] {
  if (texte === null) {
    return [];
  }

  try {
    const donnees: unknown = JSON.parse(texte);

    if (!Array.isArray(donnees)) {
      return [];
    }

    const panier: LignePanier[] = [];

    for (const element of donnees as unknown[]) {
      const ligne: unknown = element;

      if (
        typeof ligne !== "object" ||
        ligne === null ||
        !("id" in ligne) ||
        !("quantite" in ligne)
      ) {
        continue;
      }

      if (
        typeof ligne.id !== "number" ||
        typeof ligne.quantite !== "number" ||
        !Number.isInteger(ligne.id) ||
        !Number.isInteger(ligne.quantite) ||
        ligne.quantite <= 0
      ) {
        continue;
      }

      const produit = catalogue.find(
        (p) => p.id === ligne.id
      );

      if (!produit || produit.stock <= 0) {
        continue;
      }

      const quantite = Math.min(
        ligne.quantite,
        produit.stock
      );

      panier.push({
        produit,
        quantite
      });
    }

    return panier;
  } catch {
    return [];
  }
}
