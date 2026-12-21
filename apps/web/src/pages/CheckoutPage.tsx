import { useState } from 'react';
import { useI18n } from '../i18n';
import { CheckoutForm } from '../components/CheckoutForm';
import { navigate } from '../router';

export function CheckoutPage() {
  const { t } = useI18n();
  const [placedId, setPlacedId] = useState<string | null>(null);

  if (placedId) {
    navigate(`order/${placedId}`);
    return null;
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-bold">{t('checkout.title')}</h1>
      <p className="mt-2 text-stone-500">{t('checkout.subtitle')}</p>
      <div className="mt-8">
        <CheckoutForm onPlaced={setPlacedId} />
      </div>
    </div>
  );
}