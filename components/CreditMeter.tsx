"use client";

import { useEffect, useState } from "react";

type Account = { credits: number | null; live: boolean; floor: number; liveToday: number };

export default function CreditMeter() {
  const [account, setAccount] = useState<Account | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/account")
      .then((r) => r.json())
      .then((data: Account) => {
        if (alive) setAccount(data);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  if (!account || account.credits === null) {
    return (
      <p className="creditMeter">
        <i />
        Precomputed looks only
      </p>
    );
  }

  const low = account.credits <= account.floor;
  return (
    <p className={`creditMeter${low ? " low" : ""}`} title="Try-on credits remaining on the house account, read live from Clothsy.">
      <i />
      {account.credits} try-on credits left
    </p>
  );
}
