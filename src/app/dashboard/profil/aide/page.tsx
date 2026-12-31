import { Card, SettingsShell } from "@/components/SettingsShell";
import { SUPPORT_WHATSAPP } from "@/lib/profile";

const FAQ = [
  {
    q: "Comment fonctionne la précommande ?",
    a: "Tu verses un acompte de 30 % du montant total. Le solde est réglé à l'arrivée de ta commande, avant la remise du colis.",
  },
  {
    q: "Quels sont les délais de livraison ?",
    a: "Le délai est indiqué sur chaque produit. Il court à partir de la validation de ton acompte.",
  },
  {
    q: "Comment gagner des gains avec mon lien ?",
    a: "Partage le lien de parrainage depuis la fiche d'un produit. Quand une personne s'inscrit ou commande avec ton lien, tes gains apparaissent dans l'onglet Gains.",
  },
  {
    q: "Puis-je changer ma ville ou mon quartier ?",
    a: "Oui, dans Informations personnelles, ou en ajoutant une adresse de livraison supplémentaire.",
  },
];

export default function Aide() {
  return (
    <SettingsShell title="Aide et support" subtitle="Trouve une réponse rapide ou contacte l'équipe.">
      <a
        href={`https://wa.me/${SUPPORT_WHATSAPP}`}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-4 rounded-3xl bg-green p-5 text-navy shadow-lg shadow-navy/15 transition active:scale-[0.98]"
      >
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/60 text-2xl">💬</span>
        <span>
          <span className="block font-extrabold">Écrire sur WhatsApp</span>
          <span className="block text-sm text-navy/70">Réponse rapide de l'équipe</span>
        </span>
      </a>

      <div>
        <p className="mb-3 px-1 text-xs font-bold uppercase tracking-[0.2em] text-navy/45">Questions fréquentes</p>
        <div className="flex flex-col gap-3">
          {FAQ.map((item) => (
            <Card key={item.q} className="p-0">
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-bold">
                  {item.q}
                  <span className="text-brand transition group-open:rotate-45">+</span>
                </summary>
                <p className="px-5 pb-5 text-sm leading-relaxed text-navy/70">{item.a}</p>
              </details>
            </Card>
          ))}
        </div>
      </div>
    </SettingsShell>
  );
}
