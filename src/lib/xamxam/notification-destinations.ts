export const notificationDestinations = [
  { path: "/xamxam", label: "Accueil Majalis" },
  { path: "/xamxam/agenda", label: "Agenda" },
  { path: "/xamxam/wirds", label: "Wirds" },
  { path: "/xamxam/wirds/mahfuz", label: "Wird Mahfuz" },
  { path: "/xamxam/livres", label: "Xassida / Livres" },
  { path: "/xamxam/coran", label: "Coran" },
  { path: "/xamxam/prieres", label: "Prières & Qibla" },
  { path: "/xamxam/favoris", label: "Favoris" },
  { path: "/xamxam/playlists", label: "Playlists" },
  { path: "/xamxam/videos", label: "Vidéos" },
  { path: "/xamxam/cheikh", label: "Le Cheikh" },
] as const;

export type NotificationDestinationPath =
  (typeof notificationDestinations)[number]["path"];

export function isNotificationDestinationPath(
  path: string
): path is NotificationDestinationPath {
  return notificationDestinations.some(
    (destination) => destination.path === path
  );
}
