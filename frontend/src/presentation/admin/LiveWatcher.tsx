"use client";

import { useEffect } from "react";
import { chime } from "@/lib/chime";
import { countryName } from "@/lib/countries";
import { startLive } from "@/lib/live-store";
import { useToast } from "@/presentation/admin/primitives";

/** يراقب الزوار الأحياء من أي صفحة في اللوحة: كل زائر جديد = إشعار على الشاشة + نغمة هادئة. */
export default function LiveWatcher() {
  const toast = useToast();
  useEffect(
    () =>
      startLive((v) => {
        chime();
        toast("ok", `زائر جديد من ${countryName(v.country)}${v.is_ads ? " · من إعلان Google" : ""}`);
      }),
    [toast],
  );
  return null;
}
