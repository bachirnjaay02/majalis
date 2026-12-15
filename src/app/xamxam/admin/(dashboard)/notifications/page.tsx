import CustomNotificationForm from "@/components/xamxam/admin/CustomNotificationForm";

export default function AdminNotificationsPage() {
  return (
    <div>
      <h1 className="font-[family-name:var(--font-xamxam-display)] text-2xl font-semibold text-[#241d14] dark:text-[#f3e9d2]">
        Notifications personnalisées
      </h1>
      <p className="mt-1 max-w-2xl text-sm text-[#241d14]/50 dark:text-[#f3e9d2]/50">
        Rédige un message et envoie-le immédiatement à tous les appareils qui
        ont autorisé les notifications. Il n’y a pas de compte ni d’abonnement
        payant; l’accord du navigateur reste obligatoire.
      </p>
      <CustomNotificationForm />
    </div>
  );
}
