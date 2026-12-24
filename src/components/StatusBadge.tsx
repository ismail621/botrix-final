import React from 'react';
import { ORDER_STATUS_META, PAYMENT_STATUS_META } from '../lib/format';
import type { Lang, OrderStatus, PaymentStatus } from '../types';

export const OrderStatusBadge: React.FC<{ status: OrderStatus; lang: Lang }> = ({
  status,
  lang,
}) => {
  const meta = ORDER_STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border whitespace-nowrap ${meta.colorClass}`}
    >
      {lang === 'ar' ? meta.ar : meta.en}
    </span>
  );
};

export const PaymentStatusBadge: React.FC<{ status: PaymentStatus; lang: Lang }> = ({
  status,
  lang,
}) => {
  const meta = PAYMENT_STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border whitespace-nowrap ${meta.colorClass}`}
    >
      {lang === 'ar' ? meta.ar : meta.en}
    </span>
  );
};
