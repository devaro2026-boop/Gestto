import { useState, useEffect } from 'react';
import { Appointment } from '../types';
import { format, parseISO } from 'date-fns';
import { Calendar as CalendarIcon, Clock, User, Phone, CheckCircle, XCircle, Settings, Save, Check, Trash2, History, Copy, Download, Printer, ExternalLink, Globe, QrCode, DollarSign, Home, Building2, MapPin, Navigation, Car } from 'lucide-react';
import NotificationBell from '../components/NotificationBell';
import { getActiveStoreSlug } from '../utils/multiStore';
import { usePWAInstall } from '../hooks/usePWAInstall';

export default function Dashboard() {
  const { isInstallable, promptInstall } = usePWAInstall();
  const [appointmentFilter, setAppointmentFilter] = useState<'today' | 'future' | 'all'>('today');
  const [modalityFilter, setModalityFilter] = useState<'all' | 'clinic' | 'home'>('all');
  const [rawAppointments, setRawAppointments] = useState<Appointment[]>([]);

  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  const todayStr = `${year}-${month}-${day}`;

  const appointments = rawAppointments.filter((apt: Appointment) => {
    if (appointmentFilter === 'today') {
      if (apt.date !== todayStr) return false;
    } else if (appointmentFilter === 'future') {
      if (apt.date <= todayStr) return false;
    }

    if (modalityFilter === 'clinic' && apt.service_location === 'home') {
      return false;
    }
    if (modalityFilter === 'home' && apt.service_location !== 'home') {
      return false;
    }

    return true;
  }).sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.time.localeCompare(b.time);
  });
  
  // Settings State
  const [startHour, setStartHour] = useState('08:00');
  const [endHour, setEndHour] = useState('18:00');
  const [interval, setIntervalVal] = useState(30);
  const [workdays, setWorkdays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [flexibleDays, setFlexibleDays] = useState<Record<string, { enabled: boolean; start: string; end: string }>>({
    '1': { enabled: true, start: '08:00', end: '18:00' },
    '2': { enabled: true, start: '08:00', end: '18:00' },
    '3': { enabled: true, start: '08:00', end: '18:00' },
    '4': { enabled: true, start: '08:00', end: '18:00' },
    '5': { enabled: true, start: '08:00', end: '18:00' },
    '6': { enabled: false, start: '08:00', end: '12:00' },
    '0': { enabled: false, start: '08:00', end: '12:00' }
  });

  // Store Settings State
  const [storeName, setStoreName] = useState('Gestto Estética & Beleza');
  const [storeAddress, setStoreAddress] = useState('Av. Principal de Estética & Beleza, 1200 - Centro');
  const [storeWhatsApp, setStoreWhatsApp] = useState('11988887777');
  const [storePhone, setStorePhone] = useState('(11) 3333-2222');
  const [storeTravelFee, setStoreTravelFee] = useState<number>(15.00);
  const [storeHomeEnabled, setStoreHomeEnabled] = useState<boolean>(true);
  const [storeHomeRadius, setStoreHomeRadius] = useState<string>('Toda a cidade e região');
  const [storeSaveSuccess, setStoreSaveSuccess] = useState(false);

  // Data Cleanup Settings State
  const [cleanupEnabled, setCleanupEnabled] = useState(true);
  const [cleanupDays, setCleanupDays] = useState(30);
  const [cleanupSaveSuccess, setCleanupSaveSuccess] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);
  const [manualCleanupSuccess, setManualCleanupSuccess] = useState(false);

  // Store Mercado Pago Settings State
  const [mpStoreActive, setMpStoreActive] = useState(false);
  const [mpStorePublicKey, setMpStorePublicKey] = useState('');
  const [mpStoreAccessToken, setMpStoreAccessToken] = useState('');
  const [mpStoreSaveSuccess, setMpStoreSaveSuccess] = useState(false);
  const [mpStoreSaveError, setMpStoreSaveError] = useState('');

  // QR Code & Customer Portal states
  const activeSlug = getActiveStoreSlug();
  const portalUrl = `${window.location.origin}/loja/${activeSlug}/portal`;
  const qrCodeImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(portalUrl)}`;
  const [copied, setCopied] = useState(false);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(portalUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadQR = async () => {
    try {
      const response = await fetch(qrCodeImageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `qrcode-portal-${activeSlug}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Error downloading QR Code", err);
      // Fallback in case of CORS or fetch blocker
      window.open(qrCodeImageUrl, '_blank');
    }
  };

  const handlePrintQR = () => {
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Imprimir QR Code - Portal de Clientes</title>
            <style>
              body {
                font-family: system-ui, -apple-system, sans-serif;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                min-height: 100vh;
                margin: 0;
                padding: 20px;
                color: #171717;
                background-color: #ffffff;
                text-align: center;
              }
              .container {
                max-width: 450px;
                border: 3px solid #e5e5e5;
                padding: 40px;
                border-radius: 24px;
                box-shadow: 0 10px 15px -3px rgba(0,0,0,0.05);
              }
              .logo {
                font-size: 28px;
                font-weight: 800;
                color: #8c7355;
                margin-bottom: 5px;
                letter-spacing: -0.025em;
              }
              .subtitle {
                font-size: 14px;
                color: #6b7280;
                font-weight: 600;
                text-transform: uppercase;
                letter-spacing: 0.1em;
                margin-bottom: 30px;
              }
              .qr-box {
                background: #f9f9f9;
                padding: 24px;
                border-radius: 16px;
                margin-bottom: 30px;
                display: inline-block;
              }
              .qr-image {
                width: 250px;
                height: 250px;
                display: block;
              }
              .instruction {
                font-size: 18px;
                font-weight: 700;
                margin-bottom: 10px;
                color: #111827;
              }
              .url {
                font-size: 13px;
                color: #4b5563;
                background: #f3f4f6;
                padding: 8px 16px;
                border-radius: 9999px;
                font-weight: 500;
                display: inline-block;
              }
              @media print {
                body { min-height: auto; }
                .container { border: none; box-shadow: none; }
              }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="logo">${storeName}</div>
              <div class="subtitle">Portal de Clientes</div>
              <div class="qr-box">
                <img class="qr-image" src="${qrCodeImageUrl}" alt="QR Code" />
              </div>
              <div class="instruction">Escaneie para agendar seu horário online</div>
              <div class="url">ou acesse: ${portalUrl}</div>
            </div>
            <script>
              window.onload = function() {
                setTimeout(function() {
                  window.print();
                  window.close();
                }, 500);
              };
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  };
  
  const fetchAppointments = async () => {
    try {
      const res = await fetch('/api/appointments');
      const data = await res.json();
      setRawAppointments(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/settings/schedule_hours');
      const data = await res.json();
      if (data) {
        const start = data.start || '08:00';
        const end = data.end || '18:00';
        const daysList = data.workdays || [1, 2, 3, 4, 5];
        setStartHour(start);
        setEndHour(end);
        setIntervalVal(data.interval || 30);
        setWorkdays(daysList);

        if (data.flexibleDays) {
          setFlexibleDays(data.flexibleDays);
        } else {
          const initial: Record<string, { enabled: boolean; start: string; end: string }> = {};
          [0, 1, 2, 3, 4, 5, 6].forEach(day => {
            initial[day.toString()] = {
              enabled: daysList.includes(day),
              start: start,
              end: day === 6 ? '12:00' : end
            };
          });
          setFlexibleDays(initial);
        }
      }

      // Fetch store details
      const storeRes = await fetch('/api/settings/store_info');
      const storeData = await storeRes.json();
      if (storeData) {
        setStoreName(storeData.name || 'Gestto Estética & Beleza');
        setStoreAddress(storeData.address || 'Av. Principal de Estética & Beleza, 1200 - Centro');
        setStoreWhatsApp(storeData.whatsapp || '11988887777');
        setStorePhone(storeData.phone || '(11) 3333-2222');
        if (storeData.travel_fee !== undefined) setStoreTravelFee(Number(storeData.travel_fee));
        if (storeData.home_service_enabled !== undefined) setStoreHomeEnabled(storeData.home_service_enabled === 1 || storeData.home_service_enabled === true);
        if (storeData.home_service_radius !== undefined) setStoreHomeRadius(storeData.home_service_radius);
      }

      // Fetch cleanup settings
      const cleanupRes = await fetch('/api/settings/data_cleanup');
      const cleanupData = await cleanupRes.json();
      if (cleanupData) {
        setCleanupEnabled(cleanupData.enabled !== undefined ? cleanupData.enabled : true);
        setCleanupDays(cleanupData.retentionDays !== undefined ? cleanupData.retentionDays : 30);
      }

      // Fetch store Mercado Pago configuration
      try {
        const mpStoreRes = await fetch('/api/settings/mercado_pago_store');
        const mpStoreData = await mpStoreRes.json();
        if (mpStoreData) {
          setMpStoreActive(!!mpStoreData.active);
          setMpStorePublicKey(mpStoreData.public_key || '');
          setMpStoreAccessToken(mpStoreData.access_token || '');
        }
      } catch (err) {
        console.error("Error fetching store MP settings", err);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveMpStoreConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setMpStoreSaveSuccess(false);
    setMpStoreSaveError('');
    try {
      const res = await fetch('/api/settings/mercado_pago_store', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          active: mpStoreActive,
          public_key: mpStorePublicKey,
          access_token: mpStoreAccessToken
        })
      });
      if (res.ok) {
        setMpStoreSaveSuccess(true);
        setTimeout(() => setMpStoreSaveSuccess(false), 3000);
      } else {
        setMpStoreSaveError('Erro ao salvar as configurações.');
      }
    } catch (err) {
      setMpStoreSaveError('Erro de rede ao conectar.');
    }
  };

  useEffect(() => {
    fetchAppointments();
    fetchSettings();
    window.addEventListener('appointmentsUpdated', fetchAppointments);
    return () => {
      window.removeEventListener('appointmentsUpdated', fetchAppointments);
    };
  }, []);

  const updateStatus = async (id: number, status: string) => {
    await fetch(`/api/appointments/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    fetchAppointments();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveSuccess(false);
    try {
      const res = await fetch('/api/settings/schedule_hours', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          start: startHour,
          end: endHour,
          interval: Number(interval),
          workdays,
          flexibleDays
        })
      });
      if (res.ok) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      }
    } catch (e) {
      alert('Erro ao salvar horários de atendimento.');
    }
  };

  const handleSaveStoreSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setStoreSaveSuccess(false);
    try {
      const res = await fetch('/api/settings/store_info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: storeName,
          address: storeAddress,
          whatsapp: storeWhatsApp,
          phone: storePhone,
          travel_fee: Number(storeTravelFee),
          home_service_enabled: storeHomeEnabled ? 1 : 0,
          home_service_radius: storeHomeRadius
        })
      });
      if (res.ok) {
        setStoreSaveSuccess(true);
        setTimeout(() => setStoreSaveSuccess(false), 3000);
      }
    } catch (e) {
      alert('Erro ao salvar informações da loja.');
    }
  };

  const handleSaveCleanupSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setCleanupSaveSuccess(false);
    try {
      const res = await fetch('/api/settings/data_cleanup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enabled: cleanupEnabled,
          retentionDays: Number(cleanupDays)
        })
      });
      if (res.ok) {
        setCleanupSaveSuccess(true);
        setTimeout(() => setCleanupSaveSuccess(false), 3000);
      }
    } catch (e) {
      alert('Erro ao salvar configurações de limpeza de dados.');
    }
  };

  const handleManualCleanup = async () => {
    if (!window.confirm('Atenção: Tem certeza que deseja limpar os históricos agora? Serão removidos permanentemente agendamentos, lançamentos de caixa e notificações mais antigos do que o período de retenção definido.')) {
      return;
    }
    setIsCleaning(true);
    setManualCleanupSuccess(false);
    try {
      const res = await fetch('/api/cleanup/now', {
        method: 'POST'
      });
      if (res.ok) {
        setManualCleanupSuccess(true);
        setTimeout(() => setManualCleanupSuccess(false), 4000);
        fetchAppointments();
      } else {
        alert('Erro ao executar a limpeza de dados.');
      }
    } catch (e) {
      console.error(e);
      alert('Erro de conexão com o servidor.');
    } finally {
      setIsCleaning(false);
    }
  };

  const toggleWorkday = (dayNum: number) => {
    if (workdays.includes(dayNum)) {
      setWorkdays(workdays.filter(d => d !== dayNum));
      const updatedFlexible = { ...flexibleDays };
      if (updatedFlexible[dayNum.toString()]) {
        updatedFlexible[dayNum.toString()].enabled = false;
        setFlexibleDays(updatedFlexible);
      }
    } else {
      setWorkdays([...workdays, dayNum].sort());
      const updatedFlexible = { ...flexibleDays };
      if (updatedFlexible[dayNum.toString()]) {
        updatedFlexible[dayNum.toString()].enabled = true;
      } else {
        updatedFlexible[dayNum.toString()] = { enabled: true, start: startHour, end: dayNum === 6 ? '12:00' : endHour };
      }
      setFlexibleDays(updatedFlexible);
    }
  };

  const handleDayToggle = (dayNum: number) => {
    const dayKey = dayNum.toString();
    const currentEnabled = flexibleDays[dayKey]?.enabled ?? false;
    const updatedFlexible = { ...flexibleDays };
    
    updatedFlexible[dayKey] = {
      enabled: !currentEnabled,
      start: updatedFlexible[dayKey]?.start || startHour,
      end: updatedFlexible[dayKey]?.end || (dayNum === 6 ? '12:00' : endHour)
    };
    
    setFlexibleDays(updatedFlexible);
    
    if (!currentEnabled) {
      if (!workdays.includes(dayNum)) {
        setWorkdays([...workdays, dayNum].sort());
      }
    } else {
      setWorkdays(workdays.filter(w => w !== dayNum));
    }
  };

  const handleDayHoursChange = (dayNum: number, field: 'start' | 'end', value: string) => {
    const dayKey = dayNum.toString();
    const updatedFlexible = { ...flexibleDays };
    updatedFlexible[dayKey] = {
      ...updatedFlexible[dayKey],
      [field]: value
    };
    setFlexibleDays(updatedFlexible);
  };

  const getWhatsAppLink = (phone: string, name: string, time: string, apt?: Appointment) => {
    // Acrescentar +55 se não tiver
    let formattedPhone = phone.replace(/\D/g, '');
    if (formattedPhone.length === 10 || formattedPhone.length === 11) {
      formattedPhone = '55' + formattedPhone;
    }
    
    if (apt?.service_location === 'home') {
      let addr: any = apt.client_address;
      if (typeof addr === 'string') {
        try { addr = JSON.parse(addr); } catch (e) { /* ignore */ }
      }
      const isObj = typeof addr === 'object' && addr !== null;
      const addrObj = isObj ? (addr as Record<string, any>) : null;
      const addrStr = addrObj
        ? `${addrObj.street || ''}, ${addrObj.number || ''}${addrObj.complement ? ` (${addrObj.complement})` : ''} - ${addrObj.neighborhood || ''}, ${addrObj.city || ''}`
        : (addr ? String(addr) : 'Endereço residencial');
      const refStr = addrObj && addrObj.reference ? `\n🧭 *Ponto de Ref:* ${addrObj.reference}` : '';
      const feeStr = apt.travel_fee ? `\n🚗 *Taxa de Deslocamento:* R$ ${Number(apt.travel_fee).toFixed(2)}` : '';
      const mapsQuery = encodeURIComponent(addrStr);
      const msg = `Olá ${name}! Confirmando seu atendimento a DOMICÍLIO hoje às ${time}.\n\n🏠 *Modalidade:* Atendimento em Residência\n📍 *Endereço:* ${addrStr}${refStr}${feeStr}\n🗺️ *Rota GPS:* https://www.google.com/maps/search/?api=1&query=${mapsQuery}\n\nO especialista comparecerá com todo o material higienizado e esterilizado. Até breve!`;
      return `https://wa.me/${formattedPhone}?text=${encodeURIComponent(msg)}`;
    }

    const msg = encodeURIComponent(`Olá ${name}, confirmando seu agendamento hoje às ${time}.`);
    return `https://wa.me/${formattedPhone}?text=${msg}`;
  };

  const weekDayNames = [
    { label: 'Dom', value: 0, fullName: 'Domingo' },
    { label: 'Seg', value: 1, fullName: 'Segunda-feira' },
    { label: 'Ter', value: 2, fullName: 'Terça-feira' },
    { label: 'Qua', value: 3, fullName: 'Quarta-feira' },
    { label: 'Qui', value: 4, fullName: 'Quinta-feira' },
    { label: 'Sex', value: 5, fullName: 'Sexta-feira' },
    { label: 'Sáb', value: 6, fullName: 'Sábado' }
  ];

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-8">
      {/* PWA Installation advisory banner */}
      <div className="bg-blue-50/75 border border-blue-100 p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center space-x-3.5 text-left">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-black text-sm shadow-xs shrink-0 uppercase">
            G
          </div>
          <div>
            <h4 className="text-sm font-black text-blue-950 uppercase tracking-wider">Instalar App Gestto</h4>
            <p className="text-xs text-blue-800 font-semibold mt-0.5">
              {isInstallable 
                ? 'Adicione a ferramenta administrativa Gestto à tela inicial do seu dispositivo.'
                : 'Para instalar o Gestto administrativo no seu dispositivo, abra este painel fora do iFrame em uma nova guia.'
              }
            </p>
          </div>
        </div>
        {isInstallable ? (
          <button 
            onClick={promptInstall}
            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-black uppercase tracking-wider px-5 py-2.5 rounded-xl transition-all shadow-sm cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Instalar Gestto</span>
          </button>
        ) : (
          <a 
            href={window.location.href}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white border border-blue-200 hover:bg-blue-50/50 text-blue-700 text-xs font-black uppercase tracking-wider px-5 py-2.5 rounded-xl transition-all shadow-xs cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Nova Guia</span>
          </a>
        )}
      </div>

      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900">
            {appointmentFilter === 'today' ? 'Agenda de Hoje' : appointmentFilter === 'future' ? 'Agendamentos Futuros' : 'Todos os Agendamentos'}
          </h2>
          <p className="text-sm md:text-base text-gray-500 mt-1">{format(new Date(), 'dd/MM/yyyy')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {/* Modality Filter */}
          <div className="flex bg-gray-100 p-1 rounded-xl border border-gray-200 shadow-sm">
            <button
              onClick={() => setModalityFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${modalityFilter === 'all' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
            >
              Todos Locais
            </button>
            <button
              onClick={() => setModalityFilter('clinic')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${modalityFilter === 'clinic' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
            >
              <Building2 className="w-3 h-3" />
              <span>Salão</span>
            </button>
            <button
              onClick={() => setModalityFilter('home')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${modalityFilter === 'home' ? 'bg-white text-amber-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
            >
              <Home className="w-3 h-3" />
              <span>A Domicílio</span>
            </button>
          </div>

          {/* Time Filter */}
          <div className="flex bg-gray-100 p-1 rounded-xl border border-gray-200 shadow-sm">
            <button 
              onClick={() => setAppointmentFilter('today')} 
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${appointmentFilter === 'today' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
            >
              Hoje
            </button>
            <button 
              onClick={() => setAppointmentFilter('future')} 
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${appointmentFilter === 'future' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
            >
              Futuros
            </button>
            <button 
              onClick={() => setAppointmentFilter('all')} 
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${appointmentFilter === 'all' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
            >
              Todos
            </button>
          </div>
          <NotificationBell />
        </div>
      </header>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {appointments.length === 0 ? (
          <div className="p-8 md:p-12 text-center text-gray-500">
            {appointmentFilter === 'today' ? 'Nenhum agendamento encontrado para hoje.' : appointmentFilter === 'future' ? 'Nenhum agendamento futuro encontrado.' : 'Nenhum agendamento cadastrado.'}
          </div>
        ) : (
          <ul className="divide-y divide-gray-50">
            {appointments.map((apt) => (
              <li key={apt.id} className="p-4 md:p-6 hover:bg-gray-50/50 transition-colors flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex items-start space-x-4 md:space-x-6 flex-1">
                  <div className="shrink-0 flex flex-col items-center justify-center bg-blue-50 text-blue-700 rounded-xl w-14 h-14 md:w-16 md:h-16 font-semibold border border-blue-100 shadow-sm mt-0.5">
                    <span className="text-lg md:text-xl leading-none font-bold">{apt.time.split(':')[0]}</span>
                    <span className="text-[10px] md:text-xs opacity-80 leading-none mt-1">{apt.time.split(':')[1]}</span>
                  </div>
                  <div className="text-left flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-base md:text-lg font-bold text-gray-900">
                        {apt.patient_name}
                      </h4>
                      {apt.service_location === 'home' ? (
                        <span className="inline-flex items-center gap-1 text-[10px] md:text-xs bg-amber-100 text-amber-900 border border-amber-200 px-2.5 py-0.5 rounded-full font-black">
                          <Home className="w-3 h-3" />
                          A Domicílio
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] md:text-xs bg-gray-100 text-gray-700 border border-gray-200 px-2.5 py-0.5 rounded-full font-bold">
                          <Building2 className="w-3 h-3" />
                          No Salão
                        </span>
                      )}
                    </div>
                    <p className="text-xs md:text-sm text-gray-500 mt-0.5 md:mt-1">{apt.description}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      {appointmentFilter !== 'today' && (
                        <span className="inline-flex items-center text-[10px] md:text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-md font-bold">
                          {apt.date.split('-').reverse().join('/')}
                        </span>
                      )}
                      <span className={`inline-flex items-center px-2 py-0.5 md:px-2.5 md:py-0.5 rounded-full text-[10px] md:text-xs font-extrabold ${
                        apt.status === 'Confirmado' ? 'bg-green-100 text-green-800 border border-green-200' :
                        apt.status === 'Cancelado' || apt.status === 'Cancelled' ? 'bg-red-100 text-red-800 border border-red-200' :
                        apt.status === 'Chegou' ? 'bg-purple-100 text-purple-800 border border-purple-200 animate-pulse' :
                        apt.status === 'Finalizado' ? 'bg-teal-100 text-teal-800 border border-teal-200' :
                        'bg-yellow-100 text-yellow-800 border border-yellow-200'
                      }`}>
                        {apt.status === 'Scheduled' ? 'Agendado' : apt.status}
                      </span>
                      {apt.professional_name && (
                        <span className="inline-flex items-center gap-1 text-[10px] md:text-xs bg-slate-50 text-slate-700 border border-slate-200 px-2.5 py-0.5 rounded-full font-bold">
                          Profissional: {apt.professional_name}
                        </span>
                      )}
                    </div>

                    {/* Home Service Details Box with Route to Maps/Waze */}
                    {apt.service_location === 'home' && (() => {
                      let addr: any = apt.client_address;
                      if (typeof addr === 'string') {
                        try { addr = JSON.parse(addr); } catch (e) { /* ignore */ }
                      }
                      const isObj = typeof addr === 'object' && addr !== null;
                      const addrObj = isObj ? (addr as Record<string, any>) : null;
                      const addrStr = addrObj
                        ? `${addrObj.street || ''}, ${addrObj.number || ''}${addrObj.complement ? ` (${addrObj.complement})` : ''} - ${addrObj.neighborhood || ''}, ${addrObj.city || ''}`
                        : (addr ? String(addr) : 'Endereço residencial');
                      const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addrStr)}`;

                      return (
                        <div className="mt-3 p-3.5 bg-amber-50/80 border border-amber-200/80 rounded-2xl text-left space-y-2 text-xs">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <span className="font-bold text-amber-950 flex items-start gap-1.5">
                              <MapPin className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                              <span>{addrStr}</span>
                            </span>
                            <a
                              href={mapsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 bg-amber-600 hover:bg-amber-700 text-white font-bold text-[10px] uppercase tracking-wider px-3 py-1.5 rounded-xl transition-colors shadow-xs shrink-0"
                            >
                              <Navigation className="w-3.5 h-3.5" />
                              <span>Abrir no Maps / Waze</span>
                            </a>
                          </div>
                          {addrObj && addrObj.reference && (
                            <p className="text-[11px] text-amber-900 bg-amber-100/60 p-2 rounded-xl font-medium">
                              🧭 <strong>Ponto de Ref:</strong> {addrObj.reference}
                            </p>
                          )}
                          {apt.travel_fee !== undefined && apt.travel_fee !== null && Number(apt.travel_fee) > 0 && (
                            <p className="text-[11px] text-amber-900 font-bold flex items-center gap-1">
                              <Car className="w-3.5 h-3.5 text-amber-700" />
                              <span>Taxa de deslocamento do atendimento: R$ {Number(apt.travel_fee).toFixed(2)}</span>
                            </p>
                          )}
                        </div>
                      );
                    })()}

                  </div>
                </div>
                
                <div className="flex items-center space-x-2 md:space-x-3 self-end sm:self-auto shrink-0 mt-2 sm:mt-0">
                    <a
                      href={getWhatsAppLink(apt.patient_phone || '', apt.patient_name, apt.time, apt)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 text-green-600 bg-green-50 rounded-full hover:bg-green-100 transition-colors border border-green-100"
                      title="Enviar WhatsApp com Detalhes"
                    >
                      <Phone className="w-4 h-4 md:w-5 md:h-5" />
                    </a>
                    {apt.status !== 'Chegou' && apt.status !== 'Finalizado' && apt.status !== 'Cancelado' && apt.status !== 'Cancelled' && (
                      <button 
                        onClick={() => updateStatus(apt.id, 'Chegou')} 
                        className="p-2 text-purple-700 bg-purple-50 hover:bg-purple-100 rounded-full transition-colors border border-purple-100" 
                        title="Confirmar Chegada do Cliente"
                      >
                        <User className="w-4 h-4 md:w-5 md:h-5" />
                      </button>
                    )}
                    {apt.status !== 'Confirmado' && apt.status !== 'Finalizado' && apt.status !== 'Chegou' && (
                      <button onClick={() => updateStatus(apt.id, 'Confirmado')} className="p-2 text-blue-600 bg-blue-50 rounded-full hover:bg-blue-100 transition-colors border border-blue-100" title="Confirmar">
                        <CheckCircle className="w-4 h-4 md:w-5 md:h-5" />
                      </button>
                    )}
                    {apt.status !== 'Cancelado' && apt.status !== 'Cancelled' && apt.status !== 'Finalizado' && (
                      <button onClick={() => updateStatus(apt.id, 'Cancelado')} className="p-2 text-red-600 bg-red-50 rounded-full hover:bg-red-100 transition-colors border border-red-200" title="Cancelar">
                        <XCircle className="w-4 h-4 md:w-5 md:h-5" />
                      </button>
                    )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Portal de Clientes & QR Code de Divulgação */}
      <div id="qrcode-sharing-card" className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col md:flex-row items-center gap-8">
        <div className="shrink-0 bg-gray-50 p-4 rounded-2xl border border-gray-100 flex flex-col items-center justify-center">
          <img 
            src={qrCodeImageUrl} 
            alt="Portal de Clientes QR Code" 
            className="w-48 h-48 md:w-56 md:h-56 object-contain rounded-lg shadow-xs"
            referrerPolicy="no-referrer"
          />
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mt-3">Escaneie para testar</span>
        </div>

        <div className="flex-1 space-y-4 text-center md:text-left w-full">
          <div className="space-y-1.5">
            <span className="bg-amber-50 text-amber-800 text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-1 rounded-full inline-block">
              Divulgação e Atendimento
            </span>
            <h3 className="text-xl font-black text-gray-900 tracking-tight flex items-center justify-center md:justify-start gap-2">
              <QrCode className="w-5 h-5 text-[#a38e74]" />
              <span>QR Code & Portal de Clientes</span>
            </h3>
            <p className="text-sm text-gray-500 leading-relaxed font-medium">
              Cada loja possui seu portal exclusivo. Divulgue este QR Code no balcão de atendimento, no WhatsApp ou no Instagram para que seus clientes façam agendamentos online e acompanhem o histórico.
            </p>
          </div>

          <div className="bg-gray-50 border border-gray-100 rounded-xl p-3 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center space-x-2 text-gray-600 font-semibold truncate">
              <Globe className="w-4 h-4 text-gray-400 shrink-0" />
              <span className="truncate select-all">{portalUrl}</span>
            </div>
            <button
              onClick={handleCopyLink}
              className={`shrink-0 flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                copied 
                  ? 'bg-green-600 text-white shadow-xs' 
                  : 'bg-white text-gray-800 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar Link</span>
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 pt-1">
            <a
              href={portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#a38e74] hover:bg-[#8f7b62] text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center space-x-2 shadow-xs"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Acessar Portal</span>
            </a>

            <button
              onClick={handleDownloadQR}
              className="bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center space-x-2 shadow-xs"
            >
              <Download className="w-4 h-4 text-gray-500" />
              <span>Baixar Imagem QR</span>
            </button>

            <button
              onClick={handlePrintQR}
              className="bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center space-x-2 shadow-xs"
            >
              <Printer className="w-4 h-4 text-gray-500" />
              <span>Imprimir Totem/Placa</span>
            </button>
          </div>
        </div>
      </div>

      {/* Schedule Configuration Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-6">
        <div className="flex items-center space-x-2.5 pb-4 border-b border-gray-100">
          <Settings className="w-5 h-5 text-gray-700" />
          <div>
            <h3 className="font-bold text-gray-900">Configuração dos Horários de Atendimento</h3>
            <p className="text-xs text-gray-500 mt-0.5">Defina os dias e horários em que os clientes podem agendar pelo Portal externo</p>
          </div>
        </div>

        <form onSubmit={handleSaveSettings} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Start Hour */}
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Hora de Início</label>
              <div className="relative flex items-center bg-gray-50 border border-gray-200 rounded-xl px-3 py-2">
                <Clock className="w-4 h-4 text-gray-400 mr-2" />
                <select
                  className="w-full text-xs font-semibold outline-none bg-transparent text-gray-800"
                  value={startHour}
                  onChange={e => setStartHour(e.target.value)}
                >
                  {Array.from({ length: 24 }).map((_, i) => {
                    const h = String(i).padStart(2, '0');
                    return (
                      <optgroup key={h} label={h + ':00'}>
                        <option value={`${h}:00`}>{h}:00</option>
                        <option value={`${h}:30`}>{h}:30</option>
                      </optgroup>
                    );
                  })}
                </select>
              </div>
            </div>

            {/* End Hour */}
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Hora de Término</label>
              <div className="relative flex items-center bg-gray-50 border border-gray-200 rounded-xl px-3 py-2">
                <Clock className="w-4 h-4 text-gray-400 mr-2" />
                <select
                  className="w-full text-xs font-semibold outline-none bg-transparent text-gray-800"
                  value={endHour}
                  onChange={e => setEndHour(e.target.value)}
                >
                  {Array.from({ length: 24 }).map((_, i) => {
                    const h = String(i).padStart(2, '0');
                    return (
                      <optgroup key={h} label={h + ':00'}>
                        <option value={`${h}:00`}>{h}:00</option>
                        <option value={`${h}:30`}>{h}:30</option>
                      </optgroup>
                    );
                  })}
                </select>
              </div>
            </div>

            {/* Interval */}
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Intervalo das Sessões</label>
              <div className="relative flex items-center bg-gray-50 border border-gray-200 rounded-xl px-3 py-2">
                <Clock className="w-4 h-4 text-gray-400 mr-2" />
                <select
                  className="w-full text-xs font-semibold outline-none bg-transparent text-gray-800"
                  value={interval}
                  onChange={e => setIntervalVal(Number(e.target.value))}
                >
                  <option value={15}>15 minutos</option>
                  <option value={30}>30 minutos</option>
                  <option value={45}>45 minutos</option>
                  <option value={60}>60 minutos (1 hora)</option>
                  <option value={90}>90 minutos (1h30)</option>
                  <option value={120}>120 minutos (2 horas)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Workdays with detailed Day-by-Day Scheduling Configuration */}
          <div className="space-y-4 pt-2">
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">Configurações de Dias e Horários por Dia</label>
            <p className="text-xs text-gray-400">Ative ou desative cada dia da semana e configure horários específicos para flexibilizar seu atendimento (ex: Sábados até meio-dia).</p>
            <div className="grid grid-cols-1 gap-3 mt-3">
              {weekDayNames.map(day => {
                const dayKey = day.value.toString();
                const dayConfig = flexibleDays[dayKey] || { enabled: false, start: '08:00', end: '18:00' };
                const isDayEnabled = dayConfig.enabled;
                
                return (
                  <div key={day.value} className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-2xl border transition-all ${isDayEnabled ? 'bg-white border-gray-200' : 'bg-gray-50/60 border-gray-100 opacity-60'}`}>
                    <div className="flex items-center space-x-3 mb-3 sm:mb-0">
                      <input 
                        type="checkbox" 
                        id={`day-${day.value}`}
                        checked={isDayEnabled}
                        onChange={() => handleDayToggle(day.value)}
                        className="w-4 h-4 text-[#a38e74] border-gray-300 rounded focus:ring-[#a38e74] cursor-pointer"
                      />
                      <label htmlFor={`day-${day.value}`} className="font-bold text-gray-950 text-sm cursor-pointer select-none w-32">
                        {day.fullName}
                      </label>
                      <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full ${isDayEnabled ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        {isDayEnabled ? 'Ativo' : 'Inativo'}
                      </span>
                    </div>

                    {isDayEnabled && (
                      <div className="flex items-center space-x-4">
                        {/* Start Hour Select */}
                        <div className="flex items-center bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5">
                          <Clock className="w-3.5 h-3.5 text-gray-400 mr-2" />
                          <select
                            className="text-xs font-bold outline-none bg-transparent text-gray-800"
                            value={dayConfig.start}
                            onChange={e => handleDayHoursChange(day.value, 'start', e.target.value)}
                          >
                            {Array.from({ length: 24 }).map((_, i) => {
                              const h = String(i).padStart(2, '0');
                              return (
                                <optgroup key={h} label={h + ':00'}>
                                  <option value={`${h}:00`}>{h}:00</option>
                                  <option value={`${h}:30`}>{h}:30</option>
                                </optgroup>
                              );
                            })}
                          </select>
                        </div>
                        
                        <span className="text-xs text-gray-400 font-bold">até</span>

                        {/* End Hour Select */}
                        <div className="flex items-center bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5">
                          <Clock className="w-3.5 h-3.5 text-gray-400 mr-2" />
                          <select
                            className="text-xs font-bold outline-none bg-transparent text-gray-800"
                            value={dayConfig.end}
                            onChange={e => handleDayHoursChange(day.value, 'end', e.target.value)}
                          >
                            {Array.from({ length: 24 }).map((_, i) => {
                              const h = String(i).padStart(2, '0');
                              return (
                                <optgroup key={h} label={h + ':00'}>
                                  <option value={`${h}:00`}>{h}:00</option>
                                  <option value={`${h}:30`}>{h}:30</option>
                                </optgroup>
                              );
                            })}
                          </select>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-gray-100 pt-5 mt-4">
            {saveSuccess ? (
              <span className="text-xs text-green-600 font-semibold flex items-center space-x-1">
                <Check className="w-4 h-4" />
                <span>Configurações salvas com sucesso!</span>
              </span>
            ) : (
              <span className="text-xs text-gray-400">Clique em salvar para ativar as novas regras no Portal do Cliente.</span>
            )}
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center space-x-2 shadow-sm"
            >
              <Save className="w-4 h-4" />
              <span>Salvar Configurações</span>
            </button>
          </div>
        </form>
      </div>

      {/* Store Information Configuration Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-6">
        <div className="flex items-center space-x-2.5 pb-4 border-b border-gray-100">
          <Settings className="w-5 h-5 text-gray-700" />
          <div>
            <h3 className="font-bold text-gray-900">Informações da Loja / Clínica</h3>
            <p className="text-xs text-gray-500 mt-0.5">Defina os dados de contato e endereço que aparecem no Portal do Cliente</p>
          </div>
        </div>

        <form onSubmit={handleSaveStoreSettings} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Store Name */}
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Nome da Loja / Clínica</label>
              <input
                type="text"
                required
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs font-semibold text-gray-800 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                value={storeName}
                onChange={e => setStoreName(e.target.value)}
              />
            </div>

            {/* Store Address */}
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Endereço Completo</label>
              <input
                type="text"
                required
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs font-semibold text-gray-800 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                value={storeAddress}
                onChange={e => setStoreAddress(e.target.value)}
              />
            </div>

            {/* Store WhatsApp */}
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">WhatsApp da Loja (Somente números)</label>
              <input
                type="text"
                required
                placeholder="Ex: 11988887777"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs font-semibold text-gray-800 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                value={storeWhatsApp}
                onChange={e => setStoreWhatsApp(e.target.value.replace(/\D/g, ''))}
              />
            </div>

            {/* Store Phone */}
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Telefone Fixo / Adicional</label>
              <input
                type="text"
                placeholder="Ex: (11) 3333-2222"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs font-semibold text-gray-800 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                value={storePhone}
                onChange={e => setStorePhone(e.target.value)}
              />
            </div>
          </div>

          {/* Atendimento a Domicílio & Profissional Liberal Settings */}
          <div className="bg-amber-50/60 border border-amber-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-600 flex items-center justify-center text-white">
                  <Home className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-amber-950">Atendimento a Domicílio (Profissional Liberal / Home Care)</h4>
                  <p className="text-[11px] text-amber-800 font-medium">Configure se sua loja/clínica oferece visitas na residência do cliente (manicure, estética, etc.).</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={storeHomeEnabled}
                  onChange={e => setStoreHomeEnabled(e.target.checked)}
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600"></div>
              </label>
            </div>

            {storeHomeEnabled && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-amber-200/60">
                <div>
                  <label className="block text-[10px] font-bold text-amber-950 uppercase tracking-wider mb-1.5">
                    Taxa Padrão de Deslocamento (R$)
                  </label>
                  <div className="relative flex items-center">
                    <span className="absolute left-3 text-xs font-bold text-gray-500">R$</span>
                    <input
                      type="number"
                      step="0.50"
                      min="0"
                      className="w-full bg-white border border-amber-300 rounded-xl pl-9 pr-4 py-2 text-xs font-bold text-gray-900 focus:ring-2 focus:ring-amber-500 outline-none"
                      value={storeTravelFee}
                      onChange={e => setStoreTravelFee(Number(e.target.value))}
                    />
                  </div>
                  <span className="text-[9px] text-amber-800 font-medium mt-1 block">
                    Taxa cobrada para cobrir combustível/transporte quando o especialista não definir taxa própria.
                  </span>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-amber-950 uppercase tracking-wider mb-1.5">
                    Raio ou Regiões de Atendimento
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Até 15km da clínica, Toda a cidade"
                    className="w-full bg-white border border-amber-300 rounded-xl px-4 py-2 text-xs font-bold text-gray-900 focus:ring-2 focus:ring-amber-500 outline-none"
                    value={storeHomeRadius}
                    onChange={e => setStoreHomeRadius(e.target.value)}
                  />
                  <span className="text-[9px] text-amber-800 font-medium mt-1 block">
                    Informa aos clientes as regiões atendidas para agendamentos domiciliares.
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-gray-100 pt-5 mt-4">
            {storeSaveSuccess ? (
              <span className="text-xs text-green-600 font-semibold flex items-center space-x-1">
                <Check className="w-4 h-4" />
                <span>Informações salvas com sucesso!</span>
              </span>
            ) : (
              <span className="text-xs text-gray-400">Clique em salvar para atualizar as informações de contato no Portal do Cliente.</span>
            )}
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center space-x-2 shadow-sm"
            >
              <Save className="w-4 h-4" />
              <span>Salvar Informações</span>
            </button>
          </div>
        </form>
      </div>

      {/* Mercado Pago Integration Configuration Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-6">
        <div className="flex items-center space-x-2.5 pb-4 border-b border-gray-100">
          <DollarSign className="w-5 h-5 text-gray-700" />
          <div>
            <h3 className="font-bold text-gray-900">Integração Mercado Pago (Configurações da Loja)</h3>
            <p className="text-xs text-gray-500 mt-0.5">Configure suas credenciais do Mercado Pago para aceitar pagamentos online (Pix) no PDV e para seus clientes</p>
          </div>
        </div>

        <form onSubmit={handleSaveMpStoreConfig} className="space-y-6">
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-200/60">
            <div>
              <span className="text-xs font-bold text-gray-800 block">Ativar Mercado Pago</span>
              <span className="text-[10px] text-gray-400 mt-0.5 block">Habilita pagamentos dinâmicos via Pix e cartão nas suas transações</span>
            </div>
            <button
              type="button"
              onClick={() => setMpStoreActive(!mpStoreActive)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${mpStoreActive ? 'bg-blue-600' : 'bg-gray-200'}`}
            >
              <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${mpStoreActive ? 'translate-x-5' : 'translate-x-0'}`} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Chave Pública (Public Key)</label>
              <input
                type="text"
                required={mpStoreActive}
                placeholder="Ex: APP_USR-..."
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs font-mono text-gray-800 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                value={mpStorePublicKey}
                onChange={e => setMpStorePublicKey(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Token de Acesso (Access Token)</label>
              <input
                type="password"
                required={mpStoreActive}
                placeholder="Ex: APP_USR-..."
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs font-mono text-gray-800 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                value={mpStoreAccessToken}
                onChange={e => setMpStoreAccessToken(e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-gray-100 pt-5 mt-4">
            {mpStoreSaveSuccess ? (
              <span className="text-xs text-green-600 font-semibold flex items-center space-x-1">
                <Check className="w-4 h-4" />
                <span>Configurações do Mercado Pago salvas com sucesso!</span>
              </span>
            ) : mpStoreSaveError ? (
              <span className="text-xs text-red-600 font-semibold flex items-center space-x-1">
                <span>{mpStoreSaveError}</span>
              </span>
            ) : (
              <span className="text-xs text-gray-400">Suas credenciais são guardadas de forma 100% isolada e segura.</span>
            )}
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center space-x-2 shadow-sm"
            >
              <Save className="w-4 h-4" />
              <span>Salvar Mercado Pago</span>
            </button>
          </div>
        </form>
      </div>

      {/* Data Cleanup / History Pruning Configuration Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-6">
        <div className="flex items-center space-x-2.5 pb-4 border-b border-gray-100">
          <History className="w-5 h-5 text-gray-700" />
          <div>
            <h3 className="font-bold text-gray-900">Limpeza de Histórico e Privacidade</h3>
            <p className="text-xs text-gray-500 mt-0.5">Defina o período de retenção para os agendamentos, registros de caixa e notificações do sistema</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Automatic Cleanup Form */}
          <form onSubmit={handleSaveCleanupSettings} className="space-y-6 border-r border-gray-100 pr-0 lg:pr-8">
            <h4 className="text-sm font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-blue-600"></span>
              <span>Limpeza Diária Automática</span>
            </h4>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-xs font-bold text-gray-700 uppercase tracking-wider block">Ativar Limpeza Automática</label>
                  <span className="text-[11px] text-gray-400 mt-0.5 block">Executa uma rotina de remoção diária automática</span>
                </div>
                <div className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    id="cleanup-toggle"
                    className="sr-only peer"
                    checked={cleanupEnabled}
                    onChange={e => setCleanupEnabled(e.target.checked)}
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Período de Retenção de Dados</label>
                <select
                  disabled={!cleanupEnabled}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs font-semibold text-gray-800 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  value={cleanupDays}
                  onChange={e => setCleanupDays(Number(e.target.value))}
                >
                  <option value={15}>Manter somente os últimos 15 dias</option>
                  <option value={30}>Manter somente os últimos 30 dias (Recomendado)</option>
                  <option value={60}>Manter somente os últimos 60 dias</option>
                  <option value={90}>Manter somente os últimos 90 dias</option>
                  <option value={180}>Manter somente os últimos 180 dias</option>
                </select>
                <p className="text-[10px] text-gray-400 mt-2 leading-relaxed">
                  Todos os agendamentos (incluindo meus agendamentos do portal do cliente), fluxos de caixa e notificações mais antigos do que este limite serão removidos de forma definitiva a cada 24 horas.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-gray-100 pt-5">
              {cleanupSaveSuccess ? (
                <span className="text-xs text-green-600 font-semibold flex items-center space-x-1">
                  <Check className="w-4 h-4" />
                  <span>Configurações salvas!</span>
                </span>
              ) : (
                <span className="text-xs text-gray-400">Padrão: 30 dias de retenção.</span>
              )}
              <button
                type="submit"
                className="bg-gray-900 hover:bg-gray-800 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center space-x-2 shadow-sm"
              >
                <Save className="w-4 h-4" />
                <span>Salvar Configuração</span>
              </button>
            </div>
          </form>

          {/* Manual Immediate Cleanup Section */}
          <div className="flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-gray-900 flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-red-500"></span>
                <span>Limpeza Manual Imediata</span>
              </h4>
              <p className="text-xs text-gray-500 leading-relaxed">
                Se você deseja limpar a base de dados imediatamente de acordo com o período de retenção atual de <span className="font-bold text-gray-900">{cleanupDays} dias</span>, você pode acionar a rotina de limpeza manual agora mesmo.
              </p>
              <div className="bg-red-50/50 rounded-xl p-4 border border-red-100 flex items-start space-x-3">
                <Trash2 className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <div className="text-[11px] text-red-700 leading-relaxed font-semibold">
                  Esta ação é irreversível e excluirá permanentemente dados de histórico fora do período de retenção (antes de {format(new Date(Date.now() - cleanupDays * 24 * 60 * 60 * 1000), 'dd/MM/yyyy')}).
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-gray-100 pt-5">
              {manualCleanupSuccess ? (
                <span className="text-xs text-green-600 font-semibold flex items-center space-x-1">
                  <Check className="w-4 h-4" />
                  <span>Histórico limpo com sucesso!</span>
                </span>
              ) : (
                <span className="text-xs text-gray-400">Clique para executar.</span>
              )}
              <button
                type="button"
                onClick={handleManualCleanup}
                disabled={isCleaning}
                className="bg-red-600 hover:bg-red-700 disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center space-x-2 shadow-sm"
              >
                {isCleaning ? (
                  <>
                    <Clock className="w-4 h-4 animate-spin" />
                    <span>Limpando Base...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>Limpar Histórico Agora</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
