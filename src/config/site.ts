// Informations de l'organisme, centralisées pour être modifiées à un seul endroit.

interface SiteInfo {
  name: string;
  shortName: string;
  country: string;
  tagline: string;
  hours: string | null;
  // À renseigner dès qu'ils sont confirmés : tant qu'ils valent null, ils ne sont pas affichés.
  address: string | null;
  phone: string | null;
  whatsapp: string | null;
  /** Adresses e-mail de contact. */
  emails: string[];
  // Texte expliquant comment régler l'avance (virement, mobile money, etc.).
  paymentInstructions: string | null;
}

export const SITE: SiteInfo = {
  name: 'PANAMA MARITIME TECHNICAL SYSTEM',
  shortName: 'PMTS',
  country: 'Republic of Panama',
  tagline:
    'Panama’s leading maritime training centre – offering IMO-compliant, STCW-certified programmes for officers, cadets and seafarers around the world.',
  hours: 'Monday – Friday, 08:00 – 17:00 (EST)',
  address: 'Panama City',
  // Vide : aucune adresse affichée sur le site (demande du client, 2026-11-29). L'adresse
  // contact.admin@panamamaritime-training.co sert sur les certificats, pas sur le site.
  emails: [],
  // En attente. Numéros fournis : +507 000 000 (invalide) et +507 6000 0000 (semble factice).
  phone: '+507 833-6462',
  whatsapp: null,
  paymentInstructions: null,
};
