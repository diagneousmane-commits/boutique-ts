import "./style.css";
import { catalogue } from "./catalogue.ts";
import { estTri, formatPrix, trierProduits } from "./outils.ts";
import { ajouterAuPanier, nombreArticles, retirerDuPanier, quantiteDans, changerQuantite, CODE_PROMO, resumeCommande, codeValide } from "./panier.ts";
import type { LignePanier, Produit, Tri, Resume } from "./types.ts";

// 1. Récupérer les éléments de la page. querySelector peut renvoyer null : on vérifie une fois pour toutes.
function trouver<T extends HTMLElement>(selecteur: string): T {
  const element = document.querySelector<T>(selecteur);
  if (!element) {
    throw new Error(`Élément ${selecteur} introuvable : vérifiez index.html`);
  }
  return element;
}

const zoneCatalogue = trouver<HTMLDivElement>("#catalogue");
const listePanier = trouver<HTMLUListElement>("#lignes-panier");
const zoneTotal = trouver<HTMLElement>("#total");
const compteur = trouver<HTMLSpanElement>("#compteur");
const champRecherche = trouver<HTMLInputElement>("#recherche");
const filtreCategorie = trouver<HTMLSelectElement>("#filtre-categorie");


let panier: LignePanier[] = [];

function creerCarte(produit: Produit): HTMLElement {
  const carte = document.createElement("article");
  carte.className = "carte";

  const titre = document.createElement("h3");
  titre.textContent = produit.nom;

  const prix = document.createElement("p");
  prix.className = "prix";
  prix.textContent = formatPrix(produit.prix);

  // AJOUT ÉTAPE 12 Calcul du stock restant sans modifier produit.stock
  const dejaDansPanier = quantiteDans(panier, produit.id);  
  const reste = produit.stock - dejaDansPanier; 

  // AJOUT ÉTAPE 12 Création de la ligne d'information sur le stock
  const stockInfo = document.createElement("p"); 
  stockInfo.className = "stock"; 

  const bouton = document.createElement("button");
  bouton.type = "button";
  if (produit.stock === 0) {
    stockInfo.textContent = "Rupture de stock"; 
    bouton.textContent = "Épuisé";
    bouton.disabled = true;
  } else if (reste <= 0) {
    // [AJOUT ÉTAPE 12] Cas où tout le stock est déjà dans le panier
    stockInfo.textContent = "Tout le stock est dans votre panier"; 
    bouton.textContent = "Stock atteint"; 
    bouton.disabled = true; 
  } else {
    // AJOUT ÉTAPE 12 Texte dynamique selon le stock restant
    stockInfo.textContent = reste <= 3? `Plus que ${reste} disponible(s)`: `En stock : ${reste}`; 
    // AJOUT ÉTAPE 12
    bouton.textContent = "Ajouter au panier";
    bouton.addEventListener("click", () => {
      panier = ajouterAuPanier(panier, produit);
      afficherPanier();
      afficherCatalogue(); 
    });
  }

  carte.append(titre, prix, stockInfo, bouton); 
  return carte;
}

// trier le catalogue
const choixTri = trouver<HTMLSelectElement>("#tri");
let triActuel: Tri = "aucun";

function produitsAffiches(): Produit[] {
  const texte = champRecherche.value.trim().toLowerCase();
  const categorie = filtreCategorie.value;

  const filtres = catalogue.filter((p) => {
    const bonneCategorie = categorie === "toutes" || p.categorie === categorie;
    const bonNom = p.nom.toLowerCase().includes(texte);
    return bonneCategorie && bonNom;
  });

  return trierProduits(filtres, triActuel);
}

choixTri.addEventListener("change", () => {
  if (estTri(choixTri.value)) {
    triActuel = choixTri.value;
    afficherCatalogue();
  }
});

function afficherCatalogue(): void {
  const produits = produitsAffiches();
  if (produits.length === 0) {
    zoneCatalogue.textContent = "Aucun produit ne correspond à votre recherche.";
    return;
  }
  zoneCatalogue.replaceChildren(...produits.map(creerCarte));
}

// 4. Le panier
function creerLignePanier(ligne: LignePanier): HTMLLIElement {
  const li = document.createElement("li");

  const boutonMoins = document.createElement("button");
  boutonMoins.type = "button";
  boutonMoins.textContent = "-";
  boutonMoins.addEventListener("click", () => {
    panier = changerQuantite(panier, ligne.produit.id, -1);
    afficherPanier();
    afficherCatalogue();
  });

  const quantiteTexte = document.createElement("span");
  quantiteTexte.textContent = String(ligne.quantite);

  const boutonPlus = document.createElement("button");
  boutonPlus.type = "button";
  boutonPlus.textContent = "+";
  boutonPlus.disabled = ligne.quantite >= ligne.produit.stock;
  boutonPlus.addEventListener("click", () => {
    panier = changerQuantite(panier, ligne.produit.id, 1);
    afficherPanier();
    afficherCatalogue();
  });

  const libelle = document.createElement("span");
  libelle.textContent = ` ${ligne.produit.nom} : ${formatPrix(ligne.produit.prix * ligne.quantite)} `;

  const retirer = document.createElement("button");
  retirer.type = "button";
  retirer.textContent = "Retirer";
  retirer.addEventListener("click", () => {
    panier = retirerDuPanier(panier, ligne.produit.id);
    afficherPanier();
    afficherCatalogue();
  });

  li.append(boutonMoins, quantiteTexte, boutonPlus, libelle, retirer);
  return li;
}
 
// Éléments du panier
const messagePanierVide = trouver<HTMLParagraphElement>(
  "#message-panier-vide"
);

const boutonVider = trouver<HTMLButtonElement>(
  "#vider-panier"
);
// Livraison et code promo
const formPromo = trouver<HTMLFormElement>("#form-promo");
const champCodePromo = trouver<HTMLInputElement>("#code-promo");
const messagePromo = trouver<HTMLParagraphElement>("#message-promo");
const zoneSousTotal = trouver<HTMLElement>("#sous-total");
const zoneRemise = trouver<HTMLElement>("#remise");
const zoneLivraison = trouver<HTMLElement>("#livraison");
let codePromoActif = "";

function afficherResume(resume: Resume): void {
  zoneSousTotal.textContent = formatPrix(resume.sousTotal);
  zoneRemise.textContent = formatPrix(resume.remise);
  zoneLivraison.textContent =
    resume.livraison === 0 ? "Offerte" : formatPrix(resume.livraison);
  zoneTotal.textContent = formatPrix(resume.total);
}

// 6. Afficher le panier
function afficherPanier(): void {
  listePanier.replaceChildren(...panier.map(creerLignePanier));
  compteur.textContent = String(nombreArticles(panier));

  // Message si le panier est vide
  messagePanierVide.hidden = panier.length !== 0;

  // Désactiver le bouton si le panier est vide
  boutonVider.disabled = panier.length === 0;

  // Met à jour sous-total, remise, livraison et total
  const resume = resumeCommande(panier, codePromoActif);
  afficherResume(resume);
}

// Bouton pour vider le panier
boutonVider.addEventListener("click", () => {
  const confirmation = confirm("Voulez-vous vraiment vider le panier ?");

  if (confirmation) {
    panier = [];
    afficherPanier();
    afficherCatalogue();
  }
});

formPromo.addEventListener("submit", (event) => {
  event.preventDefault();
  const saisie = champCodePromo.value;

  if (codeValide(saisie)) {
    codePromoActif = CODE_PROMO;
    messagePromo.textContent = `Code ${CODE_PROMO} appliqué : 10 % de remise.`;
  } else {
    codePromoActif = "";
    messagePromo.textContent = "Code inconnu.";
  }

  afficherPanier();
});

// 5. Les filtres
champRecherche.addEventListener("input", afficherCatalogue);
filtreCategorie.addEventListener("change", afficherCatalogue);

// Affichage initial
afficherCatalogue();
afficherPanier();