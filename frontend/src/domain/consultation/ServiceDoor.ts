export type ServiceIcon = "sparkles" | "heart" | "shield" | "home" | "moon" | "leaf";

/** باب من أبواب المجلس في الصفحة الرئيسية */
export type ServiceDoor = {
  icon: ServiceIcon;
  href: string;
  title: string;
  body: string;
};
