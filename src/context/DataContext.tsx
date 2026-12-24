import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  SEED_AUDIT_LOGS,
  SEED_CERTIFICATES,
  SEED_COURSES,
  SEED_MATERIALS_3D,
  SEED_MATERIALS_LASER,
  SEED_ORDERS,
  SEED_PORTFOLIO,
  SEED_PRICING_SETTINGS,
  SEED_PROMOS,
  SEED_SHIPPING_ZONES,
  SEED_SITE_SETTINGS,
  SEED_TICKETS,
  SEED_USERS,
} from '../lib/seedData';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { generateId, generateOrderNumber, generateTicketNumber } from '../lib/format';
import type {
  AuditLog,
  CartItem,
  Certificate,
  Course,
  DeliveryMethod,
  Material3D,
  MaterialLaser,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  PaymentType,
  PortfolioItem,
  PricingSettings,
  PromoCode,
  ShippingZone,
  SiteSettings,
  SupportTicket,
  TicketMessage,
  UserProfile,
  UserRole,
} from '../types';

const STORE_KEY = 'botrix_store_v1';

interface BotrixStoreState {
  courses: Course[];
  materials3D: Material3D[];
  materialsLaser: MaterialLaser[];
  pricingSettings: PricingSettings;
  shippingZones: ShippingZone[];
  siteSettings: SiteSettings;
  portfolio: PortfolioItem[];
  promoCodes: PromoCode[];
  certificates: Certificate[];
  orders: Order[];
  tickets: SupportTicket[];
  users: UserProfile[];
  auditLogs: AuditLog[];
}

const DEFAULT_STATE: BotrixStoreState = {
  courses: SEED_COURSES,
  materials3D: SEED_MATERIALS_3D,
  materialsLaser: SEED_MATERIALS_LASER,
  pricingSettings: SEED_PRICING_SETTINGS,
  shippingZones: SEED_SHIPPING_ZONES,
  siteSettings: SEED_SITE_SETTINGS,
  portfolio: SEED_PORTFOLIO,
  promoCodes: SEED_PROMOS,
  certificates: SEED_CERTIFICATES,
  orders: SEED_ORDERS,
  tickets: SEED_TICKETS,
  users: SEED_USERS,
  auditLogs: SEED_AUDIT_LOGS,
};

function loadLocalStore(): BotrixStoreState {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<BotrixStoreState>;
      return { ...DEFAULT_STATE, ...parsed };
    }
  } catch {
    // ignore
  }
  return DEFAULT_STATE;
}

interface DataContextValue extends BotrixStoreState {
  isLiveSupabase: boolean;
  // Orders
  createOrder: (input: {
    userId?: string;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    paymentMethod: PaymentMethod;
    paymentType: PaymentType;
    receiptUrl?: string;
    receiptName?: string;
    deliveryMethod: DeliveryMethod;
    shippingZone?: string;
    shippingAddress?: string;
    shippingCost: number;
    promoCode?: string;
    discountAmount: number;
    customerNotes?: string;
    items: CartItem[];
  }) => Promise<Order>;
  updateOrderStatus: (orderId: string, status: OrderStatus, actor: UserProfile, internalNotes?: string) => Promise<void>;
  updatePaymentStatus: (orderId: string, paymentStatus: PaymentStatus, actor: UserProfile) => Promise<void>;
  deleteOrder: (orderId: string, actor: UserProfile) => Promise<void>;
  // Tickets / Messages
  createTicket: (input: {
    userId?: string;
    customerName: string;
    customerEmail: string;
    customerPhone?: string;
    subject: string;
    orderNumber?: string;
    initialMessage: string;
  }) => Promise<SupportTicket>;
  replyToTicket: (
    ticketId: string,
    message: { senderId?: string; senderName: string; senderRole: UserRole; body: string }
  ) => Promise<void>;
  updateTicketStatus: (ticketId: string, status: SupportTicket['status']) => Promise<void>;
  // Manager CRUD
  upsertCourse: (course: Course, actor: UserProfile) => Promise<void>;
  deleteCourse: (id: string, actor: UserProfile) => Promise<void>;
  upsertMaterial3D: (mat: Material3D, actor: UserProfile) => Promise<void>;
  deleteMaterial3D: (id: string, actor: UserProfile) => Promise<void>;
  upsertMaterialLaser: (mat: MaterialLaser, actor: UserProfile) => Promise<void>;
  deleteMaterialLaser: (id: string, actor: UserProfile) => Promise<void>;
  updatePricingSettings: (settings: PricingSettings, actor: UserProfile) => Promise<void>;
  updateSiteSettings: (settings: SiteSettings, actor: UserProfile) => Promise<void>;
  upsertShippingZone: (zone: ShippingZone, actor: UserProfile) => Promise<void>;
  deleteShippingZone: (id: string, actor: UserProfile) => Promise<void>;
  upsertPortfolioItem: (item: PortfolioItem, actor: UserProfile) => Promise<void>;
  deletePortfolioItem: (id: string, actor: UserProfile) => Promise<void>;
  upsertPromoCode: (promo: PromoCode, actor: UserProfile) => Promise<void>;
  deletePromoCode: (id: string, actor: UserProfile) => Promise<void>;
  upsertCertificate: (cert: Certificate, actor: UserProfile) => Promise<void>;
  deleteCertificate: (id: string, actor: UserProfile) => Promise<void>;
  updateUserRole: (userId: string, role: UserRole, actor: UserProfile) => Promise<void>;
  resetDemoData: () => void;
}

const DataContext = createContext<DataContextValue | null>(null);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<BotrixStoreState>(() => loadLocalStore());

  const persistLocal = (next: BotrixStoreState) => {
    setState(next);
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota
    }
  };

  const withAudit = (
    prev: BotrixStoreState,
    actor: UserProfile,
    action: string,
    entity: string,
    details: string
  ): AuditLog[] => [
    {
      id: generateId('log'),
      actorName: actor.fullName,
      actorRole: actor.role,
      action,
      entity,
      details,
      createdAt: new Date().toISOString(),
    },
    ...prev.auditLogs.slice(0, 99),
  ];

  // Cross-tab live sync in Demo Mode! Edit price in /manager tab -> updates / client tab instantaneously!
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORE_KEY && e.newValue) {
        try {
          setState({ ...DEFAULT_STATE, ...(JSON.parse(e.newValue) as Partial<BotrixStoreState>) });
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Optional Live Supabase Hydrate + Realtime Subscription
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    const loadAll = async () => {
      const [
        coursesRes,
        mat3Res,
        matLasRes,
        priceRes,
        siteRes,
        shipRes,
        portRes,
        promoRes,
        certRes,
        ordersRes,
        ticketsRes,
        profilesRes,
        logsRes,
      ] = await Promise.all([
        supabase!.from('courses').select('*').order('created_at', { ascending: false }),
        supabase!.from('materials_3d').select('*').order('sort_order', { ascending: true }),
        supabase!.from('materials_laser').select('*').order('sort_order', { ascending: true }),
        supabase!.from('pricing_settings').select('*').eq('id', 1).maybeSingle(),
        supabase!.from('site_settings').select('*').eq('id', 1).maybeSingle(),
        supabase!.from('shipping_zones').select('*'),
        supabase!.from('portfolio_items').select('*').order('created_at', { ascending: false }),
        supabase!.from('promo_codes').select('*'),
        supabase!.from('certificates').select('*').order('issued_at', { ascending: false }),
        supabase!.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }),
        supabase!.from('support_tickets').select('*, ticket_messages(*)').order('updated_at', { ascending: false }),
        supabase!.from('profiles').select('*'),
        supabase!.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(80),
      ]);

      setState((prev) => ({
        ...prev,
        courses:
          coursesRes.data && coursesRes.data.length
            ? coursesRes.data.map((r) => ({
                id: r.id,
                titleAr: r.title_ar,
                titleEn: r.title_en,
                category: r.category,
                levelAr: r.level_ar,
                levelEn: r.level_en,
                durationHours: r.duration_hours,
                sessionsCount: r.sessions_count,
                price: Number(r.price),
                originalPrice: r.original_price ? Number(r.original_price) : undefined,
                descriptionAr: r.description_ar,
                descriptionEn: r.description_en,
                syllabusAr: r.syllabus_ar || [],
                syllabusEn: r.syllabus_en || [],
                imageUrl: r.image_url || undefined,
                isActive: r.is_active,
                isFeatured: r.is_featured,
                seatsAvailable: r.seats_available,
              }))
            : prev.courses,
        materials3D:
          mat3Res.data && mat3Res.data.length
            ? mat3Res.data.map((r) => ({
                id: r.id,
                name: r.name,
                nameAr: r.name_ar,
                densityGCm3: Number(r.density_g_cm3),
                pricePerGram: Number(r.price_per_gram),
                colors: r.colors || ['#00D4FF'],
                descriptionAr: r.description_ar || '',
                descriptionEn: r.description_en || '',
                isActive: r.is_active,
                sortOrder: r.sort_order,
              }))
            : prev.materials3D,
        materialsLaser:
          matLasRes.data && matLasRes.data.length
            ? matLasRes.data.map((r) => ({
                id: r.id,
                nameAr: r.name_ar,
                nameEn: r.name_en,
                category: r.category,
                thicknessMm: Number(r.thickness_mm),
                pricePerMinute: Number(r.price_per_minute),
                materialCostPerCm2: Number(r.material_cost_per_cm2),
                cutSpeedMmPerMin: Number(r.cut_speed_mm_per_min),
                engravePricePerCm2: Number(r.engrave_price_per_cm2),
                isActive: r.is_active,
                sortOrder: r.sort_order,
              }))
            : prev.materialsLaser,
        pricingSettings: priceRes.data
          ? {
              printerMaxXMm: Number(priceRes.data.printer_max_x_mm),
              printerMaxYMm: Number(priceRes.data.printer_max_y_mm),
              printerMaxZMm: Number(priceRes.data.printer_max_z_mm),
              minOrder3D: Number(priceRes.data.min_order_3d),
              setupFee3D: Number(priceRes.data.setup_fee_3d),
              supportFeePercent: Number(priceRes.data.support_fee_percent),
              infillBaseShellRatio: Number(priceRes.data.infill_base_shell_ratio),
              layer012Multiplier: Number(priceRes.data.layer_012_multiplier),
              layer020Multiplier: Number(priceRes.data.layer_020_multiplier),
              layer028Multiplier: Number(priceRes.data.layer_028_multiplier),
              gramsPerHourSpeed: Number(priceRes.data.grams_per_hour_speed),
              machineCostPerHour: Number(priceRes.data.machine_cost_per_hour),
              bulkDiscount5Percent: Number(priceRes.data.bulk_discount_5_percent),
              bulkDiscount10Percent: Number(priceRes.data.bulk_discount_10_percent),
              laserMaxXMm: Number(priceRes.data.laser_max_x_mm),
              laserMaxYMm: Number(priceRes.data.laser_max_y_mm),
              minOrderLaser: Number(priceRes.data.min_order_laser),
              setupFeeLaser: Number(priceRes.data.setup_fee_laser),
              depositPercent: Number(priceRes.data.deposit_percent),
            }
          : prev.pricingSettings,
        siteSettings: siteRes.data
          ? {
              brandName: siteRes.data.brand_name,
              taglineAr: siteRes.data.tagline_ar,
              taglineEn: siteRes.data.tagline_en,
              heroTitleAr: siteRes.data.hero_title_ar,
              heroTitleEn: siteRes.data.hero_title_en,
              heroSubtitleAr: siteRes.data.hero_subtitle_ar,
              heroSubtitleEn: siteRes.data.hero_subtitle_en,
              announcementAr: siteRes.data.announcement_ar,
              announcementEn: siteRes.data.announcement_en,
              showAnnouncement: siteRes.data.show_announcement,
              whatsapp: siteRes.data.whatsapp,
              phone: siteRes.data.phone,
              email: siteRes.data.email,
              facebookUrl: siteRes.data.facebook_url,
              instapayHandle: siteRes.data.instapay_handle,
              vodafoneCash: siteRes.data.vodafone_cash,
              addressAr: siteRes.data.address_ar,
              addressEn: siteRes.data.address_en,
              workingHoursAr: siteRes.data.working_hours_ar,
              workingHoursEn: siteRes.data.working_hours_en,
            }
          : prev.siteSettings,
        shippingZones:
          shipRes.data && shipRes.data.length
            ? shipRes.data.map((r) => ({
                id: r.id,
                nameAr: r.name_ar,
                nameEn: r.name_en,
                price: Number(r.price),
                etaAr: r.eta_ar,
                etaEn: r.eta_en,
                isActive: r.is_active,
              }))
            : prev.shippingZones,
        portfolio:
          portRes.data && portRes.data.length
            ? portRes.data.map((r) => ({
                id: r.id,
                titleAr: r.title_ar,
                titleEn: r.title_en,
                category: r.category,
                descriptionAr: r.description_ar,
                descriptionEn: r.description_en,
                tags: r.tags || [],
                accentColor: 'from-cyan-500 to-purple-600',
                isActive: r.is_active,
              }))
            : prev.portfolio,
        promoCodes:
          promoRes.data && promoRes.data.length
            ? promoRes.data.map((r) => ({
                id: r.id,
                code: r.code,
                discountPercent: Number(r.discount_percent),
                maxDiscount: r.max_discount ? Number(r.max_discount) : undefined,
                minOrder: Number(r.min_order),
                isActive: r.is_active,
              }))
            : prev.promoCodes,
        certificates:
          certRes.data && certRes.data.length
            ? certRes.data.map((r) => ({
                id: r.id,
                code: r.code,
                studentName: r.student_name,
                courseTitleAr: r.course_title_ar,
                courseTitleEn: r.course_title_en,
                issuedAt: r.issued_at,
                grade: r.grade,
                isValid: r.is_valid,
              }))
            : prev.certificates,
        orders:
          ordersRes.data
            ? ordersRes.data.map((r) => ({
                id: r.id,
                orderNumber: r.order_number,
                userId: r.user_id || undefined,
                customerName: r.customer_name,
                customerEmail: r.customer_email,
                customerPhone: r.customer_phone,
                status: r.status,
                paymentMethod: r.payment_method,
                paymentType: r.payment_type,
                paymentStatus: r.payment_status,
                receiptUrl: r.receipt_url || undefined,
                deliveryMethod: r.delivery_method,
                shippingZone: r.shipping_zone || undefined,
                shippingAddress: r.shipping_address || undefined,
                shippingCost: Number(r.shipping_cost),
                promoCode: r.promo_code || undefined,
                discountAmount: Number(r.discount_amount),
                subtotal: Number(r.subtotal),
                total: Number(r.total),
                depositAmount: Number(r.deposit_amount),
                customerNotes: r.customer_notes || undefined,
                internalNotes: r.internal_notes || undefined,
                items: (r.order_items || []).map((i: Record<string, unknown>) => ({
                  id: String(i.id),
                  type: i.item_type as CartItem['type'],
                  titleAr: String(i.title_ar),
                  titleEn: String(i.title_en),
                  quantity: Number(i.quantity),
                  unitPrice: Number(i.unit_price),
                  totalPrice: Number(i.total_price),
                  specs: (i.specs as CartItem['specs']) || {},
                  fileName: i.file_name ? String(i.file_name) : undefined,
                  fileDataUrl: i.file_url ? String(i.file_url) : undefined,
                })),
                createdAt: r.created_at,
                updatedAt: r.updated_at,
              }))
            : prev.orders,
        tickets:
          ticketsRes.data
            ? ticketsRes.data.map((r) => ({
                id: r.id,
                ticketNumber: r.ticket_number,
                userId: r.user_id || undefined,
                customerName: r.customer_name,
                customerEmail: r.customer_email,
                customerPhone: r.customer_phone || undefined,
                subject: r.subject,
                orderNumber: r.order_number || undefined,
                status: r.status,
                createdAt: r.created_at,
                updatedAt: r.updated_at,
                messages: (r.ticket_messages || []).map((m: Record<string, unknown>) => ({
                  id: String(m.id),
                  ticketId: String(m.ticket_id),
                  senderId: m.sender_id ? String(m.sender_id) : undefined,
                  senderName: String(m.sender_name),
                  senderRole: m.sender_role as UserRole,
                  body: String(m.body),
                  createdAt: String(m.created_at),
                })),
              }))
            : prev.tickets,
        users:
          profilesRes.data && profilesRes.data.length
            ? profilesRes.data.map((p) => ({
                id: p.id,
                email: p.email,
                fullName: p.full_name || p.email,
                phone: p.phone || '',
                university: p.university || undefined,
                role: p.role,
                createdAt: p.created_at,
              }))
            : prev.users,
        auditLogs:
          logsRes.data && logsRes.data.length
            ? logsRes.data.map((l) => ({
                id: l.id,
                actorName: l.actor_name,
                actorRole: l.actor_role,
                action: l.action,
                entity: l.entity,
                details: l.details,
                createdAt: l.created_at,
              }))
            : prev.auditLogs,
      }));
    };

    loadAll();
    const channel = supabase
      .channel('botrix-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, loadAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'support_tickets' }, loadAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ticket_messages' }, loadAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'courses' }, loadAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'materials_3d' }, loadAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'materials_laser' }, loadAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pricing_settings' }, loadAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'site_settings' }, loadAll)
      .subscribe();

    return () => {
      supabase!.removeChannel(channel);
    };
  }, []);

  const createOrder: DataContextValue['createOrder'] = async (input) => {
    const subtotal = input.items.reduce((s, i) => s + i.totalPrice, 0);
    const total = Math.max(0, Math.round(subtotal - input.discountAmount + input.shippingCost));
    const depositAmount =
      input.paymentType === 'full'
        ? total
        : Math.round(total * (state.pricingSettings.depositPercent / 100));

    const newOrder: Order = {
      id: generateId('ord'),
      orderNumber: generateOrderNumber(),
      userId: input.userId,
      customerName: input.customerName,
      customerEmail: input.customerEmail,
      customerPhone: input.customerPhone,
      status: 'pending',
      paymentMethod: input.paymentMethod,
      paymentType: input.paymentType,
      paymentStatus: input.receiptUrl ? 'deposit_paid' : 'unpaid',
      receiptUrl: input.receiptUrl,
      receiptName: input.receiptName,
      deliveryMethod: input.deliveryMethod,
      shippingZone: input.shippingZone,
      shippingAddress: input.shippingAddress,
      shippingCost: input.shippingCost,
      promoCode: input.promoCode,
      discountAmount: input.discountAmount,
      subtotal,
      total,
      depositAmount,
      customerNotes: input.customerNotes,
      items: input.items,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('orders')
        .insert({
          order_number: newOrder.orderNumber,
          user_id: newOrder.userId || null,
          customer_name: newOrder.customerName,
          customer_email: newOrder.customerEmail,
          customer_phone: newOrder.customerPhone,
          status: newOrder.status,
          payment_method: newOrder.paymentMethod,
          payment_type: newOrder.paymentType,
          payment_status: newOrder.paymentStatus,
          receipt_url: newOrder.receiptUrl || '',
          delivery_method: newOrder.deliveryMethod,
          shipping_zone: newOrder.shippingZone || '',
          shipping_address: newOrder.shippingAddress || '',
          shipping_cost: newOrder.shippingCost,
          promo_code: newOrder.promoCode || '',
          discount_amount: newOrder.discountAmount,
          subtotal: newOrder.subtotal,
          total: newOrder.total,
          deposit_amount: newOrder.depositAmount,
          customer_notes: newOrder.customerNotes || '',
        })
        .select()
        .single();
      if (!error && data) {
        newOrder.id = data.id;
        const { error: itemsErr } = await supabase.from('order_items').insert(
          input.items.map((item) => ({
            order_id: data.id,
            item_type: item.type,
            title_ar: item.titleAr,
            title_en: item.titleEn,
            quantity: item.quantity,
            unit_price: item.unitPrice,
            total_price: item.totalPrice,
            specs: item.specs,
            file_name: item.fileName || '',
            file_url: item.fileDataUrl || '',
          }))
        );
        if (itemsErr) console.error('order_items insert error:', itemsErr);
      } else if (error) {
        console.error('orders insert error:', error);
      }
    }

    persistLocal({ ...state, orders: [newOrder, ...state.orders] });
    return newOrder;
  };

  const updateOrderStatus: DataContextValue['updateOrderStatus'] = async (
    orderId,
    status,
    actor,
    internalNotes
  ) => {
    if (actor.role !== 'manager') return;
    if (isSupabaseConfigured && supabase) {
      await supabase
        .from('orders')
        .update({ status, internal_notes: internalNotes ?? undefined, updated_at: new Date().toISOString() })
        .eq('id', orderId);
    }
    const target = state.orders.find((o) => o.id === orderId);
    persistLocal({
      ...state,
      orders: state.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status,
              internalNotes: internalNotes ?? o.internalNotes,
              updatedAt: new Date().toISOString(),
            }
          : o
      ),
      auditLogs: withAudit(
        state,
        actor,
        'STATUS_UPDATE',
        'orders',
        `${target?.orderNumber || orderId} -> ${status}`
      ),
    });
  };

  const updatePaymentStatus: DataContextValue['updatePaymentStatus'] = async (
    orderId,
    paymentStatus,
    actor
  ) => {
    if (actor.role !== 'manager') return;
    if (isSupabaseConfigured && supabase) {
      await supabase
        .from('orders')
        .update({ payment_status: paymentStatus, updated_at: new Date().toISOString() })
        .eq('id', orderId);
    }
    persistLocal({
      ...state,
      orders: state.orders.map((o) =>
        o.id === orderId ? { ...o, paymentStatus, updatedAt: new Date().toISOString() } : o
      ),
      auditLogs: withAudit(state, actor, 'PAYMENT_UPDATE', 'orders', `${orderId} -> ${paymentStatus}`),
    });
  };

  const deleteOrder: DataContextValue['deleteOrder'] = async (orderId, actor) => {
    if (actor.role !== 'manager') return;
    if (isSupabaseConfigured && supabase) {
      await supabase.from('orders').delete().eq('id', orderId);
    }
    persistLocal({
      ...state,
      orders: state.orders.filter((o) => o.id !== orderId),
      auditLogs: withAudit(state, actor, 'DELETE', 'orders', `Deleted order ${orderId}`),
    });
  };

  const createTicket: DataContextValue['createTicket'] = async (input) => {
    const ticketId = generateId('tkt');
    const msg: TicketMessage = {
      id: generateId('msg'),
      ticketId,
      senderId: input.userId,
      senderName: input.customerName,
      senderRole: 'client',
      body: input.initialMessage,
      createdAt: new Date().toISOString(),
    };
    const ticket: SupportTicket = {
      id: ticketId,
      ticketNumber: generateTicketNumber(),
      userId: input.userId,
      customerName: input.customerName,
      customerEmail: input.customerEmail,
      customerPhone: input.customerPhone,
      subject: input.subject,
      orderNumber: input.orderNumber,
      status: 'open',
      messages: [msg],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase
        .from('support_tickets')
        .insert({
          ticket_number: ticket.ticketNumber,
          user_id: ticket.userId || null,
          customer_name: ticket.customerName,
          customer_email: ticket.customerEmail,
          customer_phone: ticket.customerPhone || '',
          subject: ticket.subject,
          order_number: ticket.orderNumber || '',
          status: 'open',
        })
        .select()
        .single();
      if (data) {
        ticket.id = data.id;
        await supabase.from('ticket_messages').insert({
          ticket_id: data.id,
          sender_id: input.userId || null,
          sender_name: input.customerName,
          sender_role: 'client',
          body: input.initialMessage,
        });
      }
    }
    persistLocal({ ...state, tickets: [ticket, ...state.tickets] });
    return ticket;
  };

  const replyToTicket: DataContextValue['replyToTicket'] = async (ticketId, message) => {
    const msg: TicketMessage = {
      id: generateId('msg'),
      ticketId,
      ...message,
      createdAt: new Date().toISOString(),
    };
    const nextStatus: SupportTicket['status'] =
      message.senderRole === 'client' ? 'open' : 'answered';
    if (isSupabaseConfigured && supabase) {
      await supabase.from('ticket_messages').insert({
        ticket_id: ticketId,
        sender_id: message.senderId || null,
        sender_name: message.senderName,
        sender_role: message.senderRole,
        body: message.body,
      });
      await supabase
        .from('support_tickets')
        .update({ status: nextStatus, updated_at: new Date().toISOString() })
        .eq('id', ticketId);
    }
    persistLocal({
      ...state,
      tickets: state.tickets.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              status: nextStatus,
              updatedAt: new Date().toISOString(),
              messages: [...t.messages, msg],
            }
          : t
      ),
    });
  };

  const updateTicketStatus: DataContextValue['updateTicketStatus'] = async (ticketId, status) => {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('support_tickets').update({ status }).eq('id', ticketId);
    }
    persistLocal({
      ...state,
      tickets: state.tickets.map((t) => (t.id === ticketId ? { ...t, status } : t)),
    });
  };

  const upsertCourse: DataContextValue['upsertCourse'] = async (course, actor) => {
    if (actor.role !== 'manager') return;
    const exists = state.courses.some((c) => c.id === course.id);
    if (isSupabaseConfigured && supabase) {
      await supabase.from('courses').upsert({
        id: course.id,
        title_ar: course.titleAr,
        title_en: course.titleEn,
        category: course.category,
        level_ar: course.levelAr,
        level_en: course.levelEn,
        duration_hours: course.durationHours,
        sessions_count: course.sessionsCount,
        price: course.price,
        original_price: course.originalPrice ?? null,
        description_ar: course.descriptionAr,
        description_en: course.descriptionEn,
        syllabus_ar: course.syllabusAr,
        syllabus_en: course.syllabusEn,
        image_url: course.imageUrl || '',
        is_active: course.isActive,
        is_featured: course.isFeatured,
        seats_available: course.seatsAvailable,
      });
    }
    persistLocal({
      ...state,
      courses: exists
        ? state.courses.map((c) => (c.id === course.id ? course : c))
        : [course, ...state.courses],
      auditLogs: withAudit(state, actor, exists ? 'UPDATE' : 'CREATE', 'courses', course.titleEn),
    });
  };

  const deleteCourse: DataContextValue['deleteCourse'] = async (id, actor) => {
    if (actor.role !== 'manager') return;
    if (isSupabaseConfigured && supabase) await supabase.from('courses').delete().eq('id', id);
    persistLocal({
      ...state,
      courses: state.courses.filter((c) => c.id !== id),
      auditLogs: withAudit(state, actor, 'DELETE', 'courses', `Deleted course ${id}`),
    });
  };

  const upsertMaterial3D: DataContextValue['upsertMaterial3D'] = async (mat, actor) => {
    if (actor.role !== 'manager') return;
    const exists = state.materials3D.some((m) => m.id === mat.id);
    if (isSupabaseConfigured && supabase) {
      await supabase.from('materials_3d').upsert({
        id: mat.id,
        name: mat.name,
        name_ar: mat.nameAr,
        density_g_cm3: mat.densityGCm3,
        price_per_gram: mat.pricePerGram,
        colors: mat.colors,
        description_ar: mat.descriptionAr,
        description_en: mat.descriptionEn,
        is_active: mat.isActive,
        sort_order: mat.sortOrder,
      });
    }
    persistLocal({
      ...state,
      materials3D: exists
        ? state.materials3D.map((m) => (m.id === mat.id ? mat : m))
        : [...state.materials3D, mat],
      auditLogs: withAudit(
        state,
        actor,
        exists ? 'UPDATE' : 'CREATE',
        'materials_3d',
        `${mat.name} -> ${mat.pricePerGram} EGP/g`
      ),
    });
  };

  const deleteMaterial3D: DataContextValue['deleteMaterial3D'] = async (id, actor) => {
    if (actor.role !== 'manager') return;
    if (isSupabaseConfigured && supabase) await supabase.from('materials_3d').delete().eq('id', id);
    persistLocal({
      ...state,
      materials3D: state.materials3D.filter((m) => m.id !== id),
      auditLogs: withAudit(state, actor, 'DELETE', 'materials_3d', id),
    });
  };

  const upsertMaterialLaser: DataContextValue['upsertMaterialLaser'] = async (mat, actor) => {
    if (actor.role !== 'manager') return;
    const exists = state.materialsLaser.some((m) => m.id === mat.id);
    if (isSupabaseConfigured && supabase) {
      await supabase.from('materials_laser').upsert({
        id: mat.id,
        name_ar: mat.nameAr,
        name_en: mat.nameEn,
        category: mat.category,
        thickness_mm: mat.thicknessMm,
        price_per_minute: mat.pricePerMinute,
        material_cost_per_cm2: mat.materialCostPerCm2,
        cut_speed_mm_per_min: mat.cutSpeedMmPerMin,
        engrave_price_per_cm2: mat.engravePricePerCm2,
        is_active: mat.isActive,
        sort_order: mat.sortOrder,
      });
    }
    persistLocal({
      ...state,
      materialsLaser: exists
        ? state.materialsLaser.map((m) => (m.id === mat.id ? mat : m))
        : [...state.materialsLaser, mat],
      auditLogs: withAudit(
        state,
        actor,
        exists ? 'UPDATE' : 'CREATE',
        'materials_laser',
        `${mat.nameEn} -> ${mat.pricePerMinute} EGP/min`
      ),
    });
  };

  const deleteMaterialLaser: DataContextValue['deleteMaterialLaser'] = async (id, actor) => {
    if (actor.role !== 'manager') return;
    if (isSupabaseConfigured && supabase) await supabase.from('materials_laser').delete().eq('id', id);
    persistLocal({
      ...state,
      materialsLaser: state.materialsLaser.filter((m) => m.id !== id),
      auditLogs: withAudit(state, actor, 'DELETE', 'materials_laser', id),
    });
  };

  const updatePricingSettings: DataContextValue['updatePricingSettings'] = async (
    pricingSettings,
    actor
  ) => {
    if (actor.role !== 'manager') return;
    if (isSupabaseConfigured && supabase) {
      await supabase.from('pricing_settings').upsert({
        id: 1,
        printer_max_x_mm: pricingSettings.printerMaxXMm,
        printer_max_y_mm: pricingSettings.printerMaxYMm,
        printer_max_z_mm: pricingSettings.printerMaxZMm,
        min_order_3d: pricingSettings.minOrder3D,
        setup_fee_3d: pricingSettings.setupFee3D,
        support_fee_percent: pricingSettings.supportFeePercent,
        infill_base_shell_ratio: pricingSettings.infillBaseShellRatio,
        layer_012_multiplier: pricingSettings.layer012Multiplier,
        layer_020_multiplier: pricingSettings.layer020Multiplier,
        layer_028_multiplier: pricingSettings.layer028Multiplier,
        grams_per_hour_speed: pricingSettings.gramsPerHourSpeed,
        machine_cost_per_hour: pricingSettings.machineCostPerHour,
        bulk_discount_5_percent: pricingSettings.bulkDiscount5Percent,
        bulk_discount_10_percent: pricingSettings.bulkDiscount10Percent,
        laser_max_x_mm: pricingSettings.laserMaxXMm,
        laser_max_y_mm: pricingSettings.laserMaxYMm,
        min_order_laser: pricingSettings.minOrderLaser,
        setup_fee_laser: pricingSettings.setupFeeLaser,
        deposit_percent: pricingSettings.depositPercent,
      });
    }
    persistLocal({
      ...state,
      pricingSettings,
      auditLogs: withAudit(state, actor, 'UPDATE', 'pricing_settings', 'Updated global pricing engine'),
    });
  };

  const updateSiteSettings: DataContextValue['updateSiteSettings'] = async (siteSettings, actor) => {
    if (actor.role !== 'manager') return;
    if (isSupabaseConfigured && supabase) {
      await supabase.from('site_settings').upsert({
        id: 1,
        brand_name: siteSettings.brandName,
        tagline_ar: siteSettings.taglineAr,
        tagline_en: siteSettings.taglineEn,
        hero_title_ar: siteSettings.heroTitleAr,
        hero_title_en: siteSettings.heroTitleEn,
        hero_subtitle_ar: siteSettings.heroSubtitleAr,
        hero_subtitle_en: siteSettings.heroSubtitleEn,
        announcement_ar: siteSettings.announcementAr,
        announcement_en: siteSettings.announcementEn,
        show_announcement: siteSettings.showAnnouncement,
        whatsapp: siteSettings.whatsapp,
        phone: siteSettings.phone,
        email: siteSettings.email,
        facebook_url: siteSettings.facebookUrl,
        instapay_handle: siteSettings.instapayHandle,
        vodafone_cash: siteSettings.vodafoneCash,
        address_ar: siteSettings.addressAr,
        address_en: siteSettings.addressEn,
        working_hours_ar: siteSettings.workingHoursAr,
        working_hours_en: siteSettings.workingHoursEn,
      });
    }
    persistLocal({
      ...state,
      siteSettings,
      auditLogs: withAudit(state, actor, 'UPDATE', 'site_settings', 'Updated site content & contact'),
    });
  };

  const upsertShippingZone: DataContextValue['upsertShippingZone'] = async (zone, actor) => {
    if (actor.role !== 'manager') return;
    const exists = state.shippingZones.some((z) => z.id === zone.id);
    if (isSupabaseConfigured && supabase) {
      await supabase.from('shipping_zones').upsert({
        id: zone.id,
        name_ar: zone.nameAr,
        name_en: zone.nameEn,
        price: zone.price,
        eta_ar: zone.etaAr,
        eta_en: zone.etaEn,
        is_active: zone.isActive,
      });
    }
    persistLocal({
      ...state,
      shippingZones: exists
        ? state.shippingZones.map((z) => (z.id === zone.id ? zone : z))
        : [...state.shippingZones, zone],
      auditLogs: withAudit(state, actor, exists ? 'UPDATE' : 'CREATE', 'shipping_zones', zone.nameEn),
    });
  };

  const deleteShippingZone: DataContextValue['deleteShippingZone'] = async (id, actor) => {
    if (actor.role !== 'manager') return;
    if (isSupabaseConfigured && supabase) await supabase.from('shipping_zones').delete().eq('id', id);
    persistLocal({
      ...state,
      shippingZones: state.shippingZones.filter((z) => z.id !== id),
    });
  };

  const upsertPortfolioItem: DataContextValue['upsertPortfolioItem'] = async (item, actor) => {
    if (actor.role !== 'manager') return;
    const exists = state.portfolio.some((p) => p.id === item.id);
    persistLocal({
      ...state,
      portfolio: exists
        ? state.portfolio.map((p) => (p.id === item.id ? item : p))
        : [item, ...state.portfolio],
      auditLogs: withAudit(state, actor, exists ? 'UPDATE' : 'CREATE', 'portfolio', item.titleEn),
    });
  };

  const deletePortfolioItem: DataContextValue['deletePortfolioItem'] = async (id, actor) => {
    if (actor.role !== 'manager') return;
    persistLocal({
      ...state,
      portfolio: state.portfolio.filter((p) => p.id !== id),
    });
  };

  const upsertPromoCode: DataContextValue['upsertPromoCode'] = async (promo, actor) => {
    if (actor.role !== 'manager') return;
    const normalized = { ...promo, code: promo.code.trim().toUpperCase() };
    const exists = state.promoCodes.some((p) => p.id === promo.id);
    if (isSupabaseConfigured && supabase) {
      await supabase.from('promo_codes').upsert({
        id: normalized.id,
        code: normalized.code,
        discount_percent: normalized.discountPercent,
        max_discount: normalized.maxDiscount ?? null,
        min_order: normalized.minOrder,
        is_active: normalized.isActive,
      });
    }
    persistLocal({
      ...state,
      promoCodes: exists
        ? state.promoCodes.map((p) => (p.id === promo.id ? normalized : p))
        : [normalized, ...state.promoCodes],
      auditLogs: withAudit(state, actor, exists ? 'UPDATE' : 'CREATE', 'promo_codes', normalized.code),
    });
  };

  const deletePromoCode: DataContextValue['deletePromoCode'] = async (id, actor) => {
    if (actor.role !== 'manager') return;
    if (isSupabaseConfigured && supabase) await supabase.from('promo_codes').delete().eq('id', id);
    persistLocal({
      ...state,
      promoCodes: state.promoCodes.filter((p) => p.id !== id),
    });
  };

  const upsertCertificate: DataContextValue['upsertCertificate'] = async (cert, actor) => {
    if (actor.role !== 'manager') return;
    const normalized = { ...cert, code: cert.code.trim().toUpperCase() };
    const exists = state.certificates.some((c) => c.id === cert.id);
    if (isSupabaseConfigured && supabase) {
      await supabase.from('certificates').upsert({
        id: normalized.id,
        code: normalized.code,
        student_name: normalized.studentName,
        course_title_ar: normalized.courseTitleAr,
        course_title_en: normalized.courseTitleEn,
        issued_at: normalized.issuedAt,
        grade: normalized.grade,
        is_valid: normalized.isValid,
      });
    }
    persistLocal({
      ...state,
      certificates: exists
        ? state.certificates.map((c) => (c.id === cert.id ? normalized : c))
        : [normalized, ...state.certificates],
      auditLogs: withAudit(state, actor, exists ? 'UPDATE' : 'CREATE', 'certificates', normalized.code),
    });
  };

  const deleteCertificate: DataContextValue['deleteCertificate'] = async (id, actor) => {
    if (actor.role !== 'manager') return;
    if (isSupabaseConfigured && supabase) await supabase.from('certificates').delete().eq('id', id);
    persistLocal({
      ...state,
      certificates: state.certificates.filter((c) => c.id !== id),
    });
  };

  const updateUserRole: DataContextValue['updateUserRole'] = async (userId, role, actor) => {
    if (actor.role !== 'manager') return;
    if (isSupabaseConfigured && supabase) {
      await supabase.from('profiles').update({ role }).eq('id', userId);
    }
    persistLocal({
      ...state,
      users: state.users.map((u) => (u.id === userId ? { ...u, role } : u)),
      auditLogs: withAudit(state, actor, 'ROLE_UPDATE', 'profiles', `${userId} -> ${role}`),
    });
  };

  const resetDemoData = () => {
    persistLocal(DEFAULT_STATE);
  };

  return (
    <DataContext.Provider
      value={{
        ...state,
        isLiveSupabase: isSupabaseConfigured,
        createOrder,
        updateOrderStatus,
        updatePaymentStatus,
        deleteOrder,
        createTicket,
        replyToTicket,
        updateTicketStatus,
        upsertCourse,
        deleteCourse,
        upsertMaterial3D,
        deleteMaterial3D,
        upsertMaterialLaser,
        deleteMaterialLaser,
        updatePricingSettings,
        updateSiteSettings,
        upsertShippingZone,
        deleteShippingZone,
        upsertPortfolioItem,
        deletePortfolioItem,
        upsertPromoCode,
        deletePromoCode,
        upsertCertificate,
        deleteCertificate,
        updateUserRole,
        resetDemoData,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
