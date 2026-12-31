import { Legal } from "@/components/Legal";

export default function Confidentialite() {
  return (
    <Legal title="Politique de confidentialité" updated="Version provisoire">
      <h2>1. Données collectées</h2>
      <p>Nous collectons les informations que tu fournis : nom d'utilisateur, email, téléphone, WhatsApp, pays, ville, quartier, activité, ainsi que l'historique de tes commandes et de tes gains.</p>
      <h2>2. Utilisation</h2>
      <p>Ces données servent à créer ton compte, traiter tes commandes, organiser la livraison, t'envoyer les notifications que tu as choisies et assurer la sécurité du service.</p>
      <h2>3. Partage</h2>
      <p>Le vendeur d'un produit reçoit les informations nécessaires à la livraison de ta commande (nom d'utilisateur, ville et quartier). Nous ne vendons pas tes données.</p>
      <h2>4. Conservation et sécurité</h2>
      <p>Les données sont conservées tant que ton compte est actif. Les mots de passe sont chiffrés et ne sont jamais visibles, y compris par l'équipe.</p>
      <h2>5. Tes droits</h2>
      <p>Tu peux modifier tes informations depuis la page Profil, supprimer tes adresses et gérer tes notifications. Pour toute demande supplémentaire, contacte le support.</p>
    </Legal>
  );
}
