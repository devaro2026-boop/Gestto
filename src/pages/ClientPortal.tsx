import { useState, useEffect } from 'react';
import { CatalogItem, Appointment } from '../types';
import { 
  User, Phone, Mail, Calendar, Clock, Bell, LogOut, CheckCircle2, 
  MapPin, Clipboard, ShieldCheck, ArrowRight, Sparkles, Smile, Trash2,
  Star, Search, Scissors, Award, ChevronRight, ChevronLeft, Download,
  Check, Share2, ExternalLink, MessageSquare, HelpCircle, Copy, AlertCircle,
  Home, Building2, Car, Navigation, Loader2
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface ClientNotification {
  id: number;
  patient_id: number;
  title: string;
  message: string;
  is_read: number;
  created_at: string;
}

interface Professional {
  id: number;
  name: string;
  role: string;
  rating: number;
  avatar_url: string;
  service_modes?: 'both' | 'clinic_only' | 'home_only';
  home_service_enabled?: number;
  default_travel_fee?: number;
  home_service_radius?: string;
  home_buffer_minutes?: number;
}

interface Review {
  id: number;
  patient_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export default function ClientPortal() {
  const { slug } = useParams();
  const { isInstallable, promptInstall } = usePWAInstall();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isRegistering, setIsRegistering] = useState(false);
  const [authForm, setAuthForm] = useState({ phone: '', cpf: '' });
  const [registerForm, setRegisterForm] = useState({
    name: '',
    phone: '',
    email: '',
    cpf: '',
    birth_date: ''
  });
  const [authError, setAuthError] = useState('');
  const [regError, setRegError] = useState('');

  // Portal view and navigation states
  const [activeTab, setActiveTab] = useState<'booking' | 'appointments' | 'reviews'>('booking');
  const [bookingStep, setBookingStep] = useState<1 | 2 | 3 | 4 | 5>(1); // 1: Services, 2: Pro, 3: Date/Time, 4: Summary, 5: Success

  // Catalog, Professionals and Reviews lists
  const [services, setServices] = useState<CatalogItem[]>([]);
  const [categories, setCategories] = useState<string[]>(['Todos']);
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);

  // Selection states for booking
  const [selectedServices, setSelectedServices] = useState<CatalogItem[]>([]);
  const [selectedProfessional, setSelectedProfessional] = useState<Professional | null>(null); // null means "Qualquer um"
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlot, setSelectedSlot] = useState('');
  const [bookingNote, setBookingNote] = useState('');

  // Location selection for appointment: 'clinic' (No Estabelecimento) | 'home' (A Domicílio / Na Residência)
  const [serviceLocation, setServiceLocation] = useState<'clinic' | 'home'>('clinic');
  const [clientAddress, setClientAddress] = useState({
    cep: '',
    street: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: '',
    reference: ''
  });
  const [loadingCep, setLoadingCep] = useState(false);
  const [addressError, setAddressError] = useState('');

  // User input for leaving reviews
  const [userReview, setUserReview] = useState({ rating: 5, comment: '' });
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState(false);

  // Store metadata
  const [storeInfo, setStoreInfo] = useState({
    name: 'Gestto Estética & Beleza',
    address: 'Av. Principal de Estética & Beleza, 1200 - Centro',
    whatsapp: '11988887777',
    phone: '(11) 3333-2222',
    travel_fee: 15.00,
    home_service_enabled: true,
    home_service_radius: 'Toda a cidade e região'
  });

  // Effective travel fee and grand total calculation
  const effectiveTravelFee = serviceLocation === 'home'
    ? (selectedProfessional?.default_travel_fee !== undefined && selectedProfessional?.default_travel_fee !== null
        ? Number(selectedProfessional.default_travel_fee)
        : (storeInfo.travel_fee !== undefined ? Number(storeInfo.travel_fee) : 15.00))
    : 0;

  const handleCepLookup = async (cepInput: string) => {
    const clean = cepInput.replace(/\D/g, '');
    setClientAddress(prev => ({ ...prev, cep: cepInput }));
    if (clean.length === 8) {
      setLoadingCep(true);
      setAddressError('');
      try {
        const res = await fetch(`https://viacep.com.br/ws/${clean}/json/`);
        const data = await res.json();
        if (data && !data.erro) {
          setClientAddress(prev => ({
            ...prev,
            cep: clean.replace(/(\d{5})(\d{3})/, '$1-$2'),
            street: data.logradouro || prev.street,
            neighborhood: data.bairro || prev.neighborhood,
            city: data.localidade ? `${data.localidade} - ${data.uf}` : prev.city
          }));
        } else {
          setAddressError('CEP não encontrado. Preencha o endereço manualmente.');
        }
      } catch (err) {
        console.error('ViaCEP lookup error', err);
      } finally {
        setLoadingCep(false);
      }
    }
  };

  // Portal data states
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [notifications, setNotifications] = useState<ClientNotification[]>([]);
  
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState<'manha' | 'tarde' | 'noite'>('manha');
  const [isShopClosed, setIsShopClosed] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [createdAppointmentId, setCreatedAppointmentId] = useState<number | null>(null);

  // Copied alert state
  const [copied, setCopied] = useState(false);
  const [showBellMenu, setShowBellMenu] = useState(false);

  const fetchStoreInfo = async () => {
    try {
      const res = await fetch('/api/settings/store_info', {
        headers: { 'x-store-slug': slug || 'principal' }
      });
      const data = await res.json();
      if (data) {
        setStoreInfo({
          name: data.name || 'Gestto Estética & Beleza',
          address: data.address || 'Av. Principal de Estética & Beleza, 1200 - Centro',
          whatsapp: data.whatsapp || '11988887777',
          phone: data.phone || '(11) 3333-2222',
          travel_fee: data.travel_fee !== undefined ? Number(data.travel_fee) : 15.00,
          home_service_enabled: data.home_service_enabled !== undefined ? Boolean(data.home_service_enabled) : true,
          home_service_radius: data.home_service_radius || 'Toda a cidade e região'
        });
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchServices = async () => {
    try {
      const res = await fetch('/api/catalog', {
        headers: { 'x-store-slug': slug || 'principal' }
      });
      const data: CatalogItem[] = await res.json();
      const onlyServices = data.filter(item => item.type === 'service');
      setServices(onlyServices);

      // Dynamically extract categories
      const cats = ['Todos'];
      onlyServices.forEach(item => {
        if (item.unit_type && !cats.includes(item.unit_type)) {
          cats.push(item.unit_type);
        }
      });
      setCategories(cats);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchProfessionals = async () => {
    try {
      const res = await fetch('/api/portal/professionals', {
        headers: { 'x-store-slug': slug || 'principal' }
      });
      const data = await res.json();
      setProfessionals(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchReviews = async () => {
    try {
      const res = await fetch('/api/portal/reviews', {
        headers: { 'x-store-slug': slug || 'principal' }
      });
      const data = await res.json();
      setReviews(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    const storedUser = localStorage.getItem('gestto_client_user');
    if (storedUser) {
      const parsed = JSON.parse(storedUser);
      setCurrentUser(parsed);
    }
    fetchServices();
    fetchStoreInfo();
    fetchProfessionals();
    fetchReviews();
  }, [slug]);

  useEffect(() => {
    if (currentUser) {
      fetchClientData();
      const interval = setInterval(fetchClientData, 15000);
      return () => clearInterval(interval);
    }
  }, [currentUser]);

  useEffect(() => {
    if (selectedDate) {
      fetchAvailableSlots();
    } else {
      setAvailableSlots([]);
      setSelectedSlot('');
    }
  }, [selectedDate, selectedProfessional, serviceLocation]);

  const fetchClientData = async () => {
    if (!currentUser) return;
    try {
      const [apptRes, notifRes] = await Promise.all([
        fetch(`/api/portal/patients/${currentUser.id}/appointments`, {
          headers: { 'x-store-slug': slug || 'principal' }
        }),
        fetch(`/api/portal/patients/${currentUser.id}/notifications`, {
          headers: { 'x-store-slug': slug || 'principal' }
        })
      ]);
      setAppointments(await apptRes.json());
      setNotifications(await notifRes.json());
    } catch (e) {
      console.error(e);
    }
  };

  const fetchAvailableSlots = async () => {
    setLoadingSlots(true);
    setIsShopClosed(false);
    setSelectedSlot('');
    try {
      const proId = selectedProfessional ? selectedProfessional.id : 'any';
      const res = await fetch(`/api/portal/available-slots?date=${selectedDate}&professional_id=${proId}&service_location=${serviceLocation}`, {
        headers: { 'x-store-slug': slug || 'principal' }
      });
      const data = await res.json();
      if (data.status === 'closed') {
        setIsShopClosed(true);
        setAvailableSlots([]);
      } else {
        setAvailableSlots(data.slots || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!authForm.phone && !authForm.cpf) {
      setAuthError('Por favor, informe seu telefone ou CPF.');
      return;
    }
    try {
      const res = await fetch('/api/portal/auth', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-store-slug': slug || 'principal'
        },
        body: JSON.stringify(authForm)
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Erro ao realizar login.');
        return;
      }
      localStorage.setItem('gestto_client_user', JSON.stringify(data));
      setCurrentUser(data);
    } catch (err) {
      setAuthError('Erro de conexão com o servidor.');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    if (!registerForm.name || !registerForm.phone) {
      setRegError('Nome e Telefone são obrigatórios.');
      return;
    }
    try {
      const res = await fetch('/api/portal/register', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-store-slug': slug || 'principal'
        },
        body: JSON.stringify(registerForm)
      });
      const data = await res.json();
      if (!res.ok) {
        setRegError(data.error || 'Erro ao realizar cadastro.');
        return;
      }
      localStorage.setItem('gestto_client_user', JSON.stringify(data));
      setCurrentUser(data);
    } catch (err) {
      setRegError('Erro de conexão com o servidor.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('gestto_client_user');
    setCurrentUser(null);
    setAppointments([]);
    setNotifications([]);
    setSelectedServices([]);
    setSelectedProfessional(null);
    setSelectedDate('');
    setSelectedSlot('');
    setBookingNote('');
    setBookingSuccess(false);
    setBookingStep(1);
    setActiveTab('booking');
  };

  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedServices.length === 0 || !selectedDate || !selectedSlot) {
      alert('Por favor, selecione os serviços, a data e o horário.');
      return;
    }

    if (serviceLocation === 'home') {
      if (!clientAddress.street || !clientAddress.number || !clientAddress.city) {
        alert('Por favor, preencha o endereço completo (Rua, Número e Cidade) para o atendimento a domicílio.');
        setBookingStep(1);
        return;
      }
    }

    const descriptions = selectedServices.map(s => s.name).join(' + ');
    const payload = {
      clinic_id: 1,
      patient_id: currentUser.id,
      date: selectedDate,
      time: selectedSlot,
      description: descriptions,
      status: 'Scheduled',
      professional_id: selectedProfessional ? selectedProfessional.id : null,
      professional_name: selectedProfessional ? selectedProfessional.name : 'Qualquer Profissional',
      service_location: serviceLocation,
      client_address: serviceLocation === 'home' ? clientAddress : null,
      travel_fee: effectiveTravelFee
    };

    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-store-slug': slug || 'principal'
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        setCreatedAppointmentId(data.id);
        setBookingSuccess(true);
        setBookingStep(5); // Go to success voucher page!
        fetchClientData();
      } else {
        alert('Ocorreu um erro ao realizar seu agendamento.');
      }
    } catch (e) {
      alert('Erro de conexão ao agendar.');
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setIsSubmittingReview(true);
    setReviewSuccess(false);

    try {
      const res = await fetch('/api/portal/reviews', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-store-slug': slug || 'principal'
        },
        body: JSON.stringify({
          patient_name: currentUser.name,
          rating: userReview.rating,
          comment: userReview.comment
        })
      });

      if (res.ok) {
        setReviewSuccess(true);
        setUserReview({ rating: 5, comment: '' });
        fetchReviews();
        setTimeout(() => setReviewSuccess(false), 5000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const markNotificationRead = async (id: number) => {
    try {
      await fetch(`/api/portal/notifications/${id}/read`, { 
        method: 'PUT',
        headers: { 'x-store-slug': slug || 'principal' }
      });
      fetchClientData();
    } catch (e) {
      console.error(e);
    }
  };

  const markAllNotificationsRead = async () => {
    try {
      const unread = notifications.filter(n => n.is_read === 0);
      await Promise.all(
        unread.map(n => fetch(`/api/portal/notifications/${n.id}/read`, { 
          method: 'PUT',
          headers: { 'x-store-slug': slug || 'principal' }
        }))
      );
      fetchClientData();
    } catch (e) {
      console.error(e);
    }
  };

  const deleteNotification = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm("Tem certeza que deseja apagar esta mensagem?")) {
      return;
    }
    try {
      const res = await fetch(`/api/portal/notifications/${id}`, { 
        method: 'DELETE',
        headers: { 'x-store-slug': slug || 'principal' }
      });
      if (res.ok) {
        fetchClientData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const unreadCount = notifications.filter(n => n.is_read === 0).length;

  // Toggle multi service selection
  const handleToggleService = (srv: CatalogItem) => {
    const isSelected = selectedServices.some(s => s.id === srv.id);
    if (isSelected) {
      setSelectedServices(selectedServices.filter(s => s.id !== srv.id));
    } else {
      setSelectedServices([...selectedServices, srv]);
    }
  };

  // Helper values calculations
  const totalAmount = selectedServices.reduce((sum, s) => sum + s.unit_price, 0);
  const grandTotal = totalAmount + effectiveTravelFee;
  
  // Format dates for Horizontal Slider
  const getNext14Days = () => {
    const days = [];
    const daysOfWeek = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    for (let i = 0; i < 14; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const dayVal = String(d.getDate()).padStart(2, '0');
      const dayStr = `${year}-${month}-${dayVal}`;
      const dayNum = d.getDate();
      const dayName = daysOfWeek[d.getDay()];
      const monthName = months[d.getMonth()];
      days.push({ dayStr, dayNum, dayName, monthName });
    }
    return days;
  };
  const next14Days = getNext14Days();

  // Segment availableSlots by periods
  const getSlotsByPeriod = () => {
    const manha: string[] = [];
    const tarde: string[] = [];
    const noite: string[] = [];

    availableSlots.forEach(slot => {
      const hour = parseInt(slot.split(':')[0]);
      if (hour < 12) {
        manha.push(slot);
      } else if (hour < 18) {
        tarde.push(slot);
      } else {
        noite.push(slot);
      }
    });

    return { manha, tarde, noite };
  };
  const { manha: manhaSlots, tarde: tardeSlots, noite: noiteSlots } = getSlotsByPeriod();

  // WhatsApp formatted link
  const getWhatsAppShareLink = () => {
    const serviceNames = selectedServices.map(s => s.name).join(', ');
    const proName = selectedProfessional ? selectedProfessional.name : 'Qualquer Profissional';
    const [year, month, day] = selectedDate.split('-');

    if (serviceLocation === 'home') {
      const fullAddr = `${clientAddress.street}, ${clientAddress.number}${clientAddress.complement ? ` (${clientAddress.complement})` : ''} - ${clientAddress.neighborhood}, ${clientAddress.city} (CEP: ${clientAddress.cep || 'N/I'})`;
      const mapsQuery = encodeURIComponent(`${clientAddress.street}, ${clientAddress.number}, ${clientAddress.neighborhood}, ${clientAddress.city}`);
      const text = `Olá! Gostaria de confirmar meu agendamento a DOMICÍLIO com ${proName} (${storeInfo.name}):\n\n🏠 *Modalidade:* Atendimento em Minha Residência\n📍 *Endereço:* ${fullAddr}\n🧭 *Ponto de Ref:* ${clientAddress.reference || 'N/A'}\n🗺️ *Rota Maps:* https://www.google.com/maps/search/?api=1&query=${mapsQuery}\n📅 *Data:* ${day}/${month}/${year} às ${selectedSlot}\n💇 *Serviço(s):* ${serviceNames}\n🚗 *Taxa Deslocamento:* ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(effectiveTravelFee)}\n💰 *Valor Total:* ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(grandTotal)}\n\nAgendado pelo Portal de Clientes Gestto!`;
      return `https://wa.me/55${storeInfo.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
    }

    const text = `Olá! Gostaria de confirmar meu agendamento no ${storeInfo.name}:\n\n📅 *Data:* ${day}/${month}/${year} às ${selectedSlot}\n💇 *Serviço(s):* ${serviceNames}\n💈 *Profissional:* ${proName}\n📍 *Local:* No Salão (${storeInfo.address})\n💰 *Valor Total:* ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalAmount)}\n\nAgendado de forma digital pelo Portal Gestto!`;
    return `https://wa.me/55${storeInfo.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
  };

  // Google Calendar formatted link
  const getGoogleCalendarLink = () => {
    const serviceNames = selectedServices.map(s => s.name).join(', ');
    const proName = selectedProfessional ? selectedProfessional.name : 'Qualquer Profissional';
    const startDateTime = `${selectedDate.replace(/-/g, '')}T${selectedSlot.replace(/:/g, '')}00`;
    // Add 1 hour default
    const endHour = parseInt(selectedSlot.split(':')[0]) + 1;
    const endHourStr = endHour.toString().padStart(2, '0');
    const endMinutesStr = selectedSlot.split(':')[1];
    const endDateTime = `${selectedDate.replace(/-/g, '')}T${endHourStr}${endMinutesStr}00`;

    const loc = serviceLocation === 'home'
      ? `${clientAddress.street}, ${clientAddress.number} - ${clientAddress.neighborhood}, ${clientAddress.city}`
      : storeInfo.address;

    const details = serviceLocation === 'home'
      ? `Atendimento a Domicílio (Residência)\nProfissional: ${proName}\nEndereço: ${loc}\nRef: ${clientAddress.reference || 'N/A'}\nServiços: ${serviceNames}\nTaxa deslocamento: R$ ${effectiveTravelFee.toFixed(2)}`
      : `Profissional: ${proName}\nLocal: ${storeInfo.address}\nServiços: ${serviceNames}`;

    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`${storeInfo.name} - Agendamento`)}&dates=${startDateTime}/${endDateTime}&details=${encodeURIComponent(details)}&location=${encodeURIComponent(loc)}`;
  };

  // Print voucher function
  const handlePrintVoucher = () => {
    window.print();
  };

  // Filtered services list
  const filteredServices = services.filter(srv => {
    const matchesSearch = srv.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (srv.description && srv.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = selectedCategory === 'Todos' || srv.unit_type === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Calculate average review
  const averageRating = reviews.length > 0 
    ? (reviews.reduce((acc, curr) => acc + curr.rating, 0) / reviews.length).toFixed(1)
    : '0.0';

  // Auth pages view
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-4 md:p-8 font-sans selection:bg-[#ebdcd0]">
        <div className="w-full max-w-5xl bg-white rounded-3xl overflow-hidden shadow-2xl border border-gray-100 grid grid-cols-1 lg:grid-cols-12 min-h-[600px] animate-fade-in">
          
          {/* Brand/Hero Panel */}
          <div className="lg:col-span-5 bg-gradient-to-tr from-[#dfd3c3] via-[#f7f5f0] to-[#ebdcd0] p-8 md:p-12 text-[#4a3e31] flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/40 rounded-full blur-3xl transform translate-x-12 -translate-y-12"></div>
            <div className="absolute bottom-0 left-0 w-80 h-80 bg-[#ebdcd0]/40 rounded-full blur-3xl transform -translate-x-12 translate-y-12"></div>
            
            <div className="relative z-10">
              <div className="flex items-center space-x-3 mb-8">
                <div className="w-10 h-10 rounded-2xl bg-white/60 backdrop-blur-md flex items-center justify-center text-[#5c4f3c] font-black text-xl border border-white/80 shadow-xs uppercase">
                  {storeInfo.name.charAt(0)}
                </div>
                <span className="text-2xl font-black tracking-tight text-[#4a3e31] lowercase">{storeInfo.name}</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight leading-tight text-[#3a2f22]">
                Seu momento de bem-estar começa aqui.
              </h2>
              <p className="text-[#5c4f3c] text-sm md:text-base mt-4 leading-relaxed font-semibold">
                Acesse nossa plataforma exclusiva para agendar seus atendimentos, ver horários disponíveis em tempo real e escolher seu especialista favorito de forma simples e rápida.
              </p>
            </div>

            <div className="relative z-10 pt-12 border-t border-[#4a3e31]/10 space-y-4">
              <div className="flex items-center space-x-3">
                <ShieldCheck className="w-5 h-5 text-[#8c7457] shrink-0" />
                <span className="text-xs font-bold text-[#4a3e31]/90">Ambiente seguro e privativo</span>
              </div>
              <div className="flex items-center space-x-3">
                <Clock className="w-5 h-5 text-[#8c7457] shrink-0" />
                <span className="text-xs font-bold text-[#4a3e31]/90">Confirmação de horário imediata</span>
              </div>
            </div>
          </div>

          {/* Form Panel */}
          <div className="lg:col-span-7 p-8 md:p-12 flex flex-col justify-center">
            {isRegistering ? (
              <div className="space-y-6">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#a38e74]">Cadastro de Novo Cliente</span>
                  <h3 className="text-2xl font-extrabold text-gray-900 mt-1">Crie sua Conta</h3>
                  <p className="text-xs text-gray-500 mt-1">Preencha seus dados para acessar o portal do cliente.</p>
                </div>

                {regError && (
                  <div className="bg-red-50 border border-red-100 p-3 rounded-xl text-xs text-red-600 font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{regError}</span>
                  </div>
                )}

                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Nome Completo</label>
                      <div className="relative flex items-center">
                        <User className="absolute left-3 w-4 h-4 text-gray-400" />
                        <input
                          type="text"
                          required
                          placeholder="Maria Silva"
                          className="w-full text-sm pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:border-[#c5b49f] focus:bg-white outline-none transition-all font-medium text-gray-800"
                          value={registerForm.name}
                          onChange={e => setRegisterForm({ ...registerForm, name: e.target.value })}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Telefone</label>
                      <div className="relative flex items-center">
                        <Phone className="absolute left-3 w-4 h-4 text-gray-400" />
                        <input
                          type="tel"
                          required
                          placeholder="(11) 99999-9999"
                          className="w-full text-sm pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:border-[#c5b49f] focus:bg-white outline-none transition-all font-medium text-gray-800"
                          value={registerForm.phone}
                          onChange={e => setRegisterForm({ ...registerForm, phone: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">CPF (Opcional)</label>
                      <input
                        type="text"
                        placeholder="123.456.789-00"
                        className="w-full text-sm px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:border-[#c5b49f] focus:bg-white outline-none transition-all font-medium text-gray-800"
                        value={registerForm.cpf}
                        onChange={e => setRegisterForm({ ...registerForm, cpf: e.target.value })}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">E-mail (Opcional)</label>
                      <div className="relative flex items-center">
                        <Mail className="absolute left-3 w-4 h-4 text-gray-400" />
                        <input
                          type="email"
                          placeholder="maria@exemplo.com"
                          className="w-full text-sm pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:border-[#c5b49f] focus:bg-white outline-none transition-all font-medium text-gray-800"
                          value={registerForm.email}
                          onChange={e => setRegisterForm({ ...registerForm, email: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Data de Nascimento (Opcional)</label>
                    <input
                      type="date"
                      className="w-full text-sm px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:border-[#c5b49f] focus:bg-white outline-none transition-all font-medium text-gray-800"
                      value={registerForm.birth_date}
                      onChange={e => setRegisterForm({ ...registerForm, birth_date: e.target.value })}
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-[#a38e74] hover:bg-[#8f7b62] text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-[#ebdcd0]/40 flex items-center justify-center space-x-2 text-sm uppercase tracking-wider cursor-pointer"
                  >
                    <span>Concluir Cadastro e Entrar</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                <div className="text-center">
                  <span className="text-xs text-gray-500">
                    Já possui cadastro?{' '}
                    <button
                      onClick={() => setIsRegistering(false)}
                      className="text-[#a38e74] hover:text-[#8f7b62] font-bold outline-none cursor-pointer"
                    >
                      Acesse sua conta
                    </button>
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#a38e74]">Acesso Restrito do Cliente</span>
                  <h3 className="text-2xl font-extrabold text-gray-900 mt-1">Bem-vindo de volta!</h3>
                  <p className="text-xs text-gray-500 mt-1">Informe seu celular ou CPF cadastrados para entrar no portal.</p>
                </div>

                {authError && (
                  <div className="bg-red-50 border border-red-100 p-3 rounded-xl text-xs text-red-600 font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{authError}</span>
                  </div>
                )}

                <form onSubmit={handleLogin} className="space-y-5">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Número de Telefone</label>
                    <div className="relative flex items-center">
                      <Phone className="absolute left-3 w-4 h-4 text-gray-400" />
                      <input
                        type="tel"
                        placeholder="(11) 99999-9999"
                        className="w-full text-sm pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:border-[#c5b49f] focus:bg-white outline-none transition-all font-medium text-gray-800"
                        value={authForm.phone}
                        onChange={e => setAuthForm({ ...authForm, phone: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="relative flex items-center">
                    <div className="w-full border-t border-gray-100"></div>
                    <span className="absolute left-1/2 transform -translate-x-1/2 bg-white px-3 text-[10px] text-gray-400 uppercase font-black tracking-wider">ou entre com CPF</span>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Seu CPF</label>
                    <input
                      type="text"
                      placeholder="000.000.000-00"
                      className="w-full text-sm px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:border-[#c5b49f] focus:bg-white outline-none transition-all font-medium text-gray-800"
                      value={authForm.cpf}
                      onChange={e => setAuthForm({ ...authForm, cpf: e.target.value })}
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-[#a38e74] hover:bg-[#8f7b62] text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-[#ebdcd0]/40 flex items-center justify-center space-x-2 text-sm uppercase tracking-wider cursor-pointer"
                  >
                    <span>Entrar no Portal</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                <div className="text-center pt-2">
                  <span className="text-xs text-gray-500">
                    Não tem uma conta?{' '}
                    <button
                      onClick={() => setIsRegistering(true)}
                      className="text-[#a38e74] hover:text-[#8f7b62] font-bold outline-none cursor-pointer"
                    >
                      Cadastre-se grátis
                    </button>
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900 selection:bg-[#ebdcd0]">
      
      {/* Top Banner Profile Branding */}
      <div className="relative h-48 md:h-64 overflow-hidden bg-gradient-to-r from-[#cfbea5] to-[#dfd3c3]">
        <img 
          src="https://images.unsplash.com/photo-1560066984-138dadb4c035?w=1200&h=400&fit=crop" 
          alt="Banner" 
          className="w-full h-full object-cover opacity-60 mix-blend-multiply"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-gray-900/80 via-transparent to-black/20"></div>
        
        {/* Navigation Floating Header over cover */}
        <div className="absolute top-0 left-0 right-0 py-4 px-4 md:px-8 flex items-center justify-between z-10 text-white">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-white/15 backdrop-blur-md flex items-center justify-center text-white font-black text-sm border border-white/20 uppercase">
              {storeInfo.name.charAt(0)}
            </div>
            <span className="text-sm font-bold tracking-tight lowercase">{storeInfo.name}</span>
          </div>

          <div className="flex items-center space-x-3">
            {isInstallable && (
              <button
                onClick={promptInstall}
                className="flex items-center space-x-1.5 bg-white/20 hover:bg-white/30 backdrop-blur-md px-3 py-1.5 rounded-lg text-xs font-bold transition-colors border border-white/20 cursor-pointer"
                title="Instalar App no dispositivo"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Instalar App</span>
              </button>
            )}
            
            {/* Notifications Bell */}
            <div className="relative">
              <button 
                onClick={() => setShowBellMenu(!showBellMenu)}
                className="relative p-2 text-white hover:text-gray-100 hover:bg-white/10 rounded-full transition-colors outline-none cursor-pointer"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-amber-500 border-2 border-amber-900 rounded-full flex items-center justify-center text-[8px] font-black text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showBellMenu && (
                <div className="absolute right-0 mt-3 w-80 bg-white border border-gray-200 rounded-2xl shadow-2xl z-50 overflow-hidden py-1 text-gray-800 text-left">
                  <div className="p-3 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-800">Mensagens e Alertas</span>
                    {unreadCount > 0 && (
                      <button 
                        onClick={markAllNotificationsRead}
                        className="text-[10px] text-[#a38e74] hover:text-[#8f7b62] font-bold cursor-pointer"
                      >
                        Marcar todas como lidas
                      </button>
                    )}
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-gray-100">
                    {notifications.map(notif => (
                      <div 
                        key={notif.id} 
                        onClick={() => notif.is_read === 0 && markNotificationRead(notif.id)}
                        className={`p-3 text-left transition-colors cursor-pointer group relative ${notif.is_read === 0 ? 'bg-[#fbf9f5]/50 hover:bg-[#fbf9f5]' : 'hover:bg-gray-50'}`}
                      >
                        <div className="flex justify-between items-start">
                          <h4 className="text-xs font-bold text-gray-900 flex items-center gap-1.5 pr-2">
                            {notif.title}
                            {notif.is_read === 0 && <span className="w-1.5 h-1.5 bg-[#a38e74] rounded-full"></span>}
                          </h4>
                          <div className="flex items-center space-x-1.5 shrink-0">
                            <span className="text-[9px] text-gray-400">
                              {format(parseISO(notif.created_at), 'dd/MM HH:mm')}
                            </span>
                            <button
                              onClick={(e) => deleteNotification(notif.id, e)}
                              className="p-1 text-gray-400 hover:text-red-500 rounded-md hover:bg-red-50 transition-colors opacity-100 lg:opacity-0 group-hover:opacity-100 focus:opacity-100 outline-none cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-xs text-gray-600 mt-1 leading-relaxed pr-6">{notif.message}</p>
                      </div>
                    ))}
                    {notifications.length === 0 && (
                      <div className="p-6 text-center text-xs text-gray-400">
                        Nenhuma mensagem recebida ainda.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Logout */}
            <button 
              onClick={handleLogout}
              className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-full transition-colors outline-none cursor-pointer"
              title="Sair do Portal"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Brand Bottom Metadata card overlay */}
        <div className="absolute bottom-4 left-4 right-4 md:left-8 md:right-8 flex flex-col md:flex-row md:items-end justify-between gap-4 z-10 text-white">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-white p-1 shadow-lg border border-white/20">
              <div className="w-full h-full rounded-xl bg-gradient-to-tr from-[#cfbea5] via-[#ebdcd0] to-[#dfd3c3] flex items-center justify-center text-[#5c4f3c] font-black text-2xl md:text-3xl uppercase">
                {storeInfo.name.charAt(0)}
              </div>
            </div>
            <div className="text-left space-y-1">
              <h1 className="text-xl md:text-2xl font-black tracking-tight drop-shadow-sm uppercase">{storeInfo.name}</h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/90">
                <span className="bg-emerald-600/90 backdrop-blur-xs px-2 py-0.5 rounded-md font-bold text-[10px] uppercase tracking-wider flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                  <span>Aberto agora</span>
                </span>
                <span className="flex items-center gap-1 font-bold">
                  <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
                  <span>{averageRating} ({reviews.length} {reviews.length === 1 ? 'avaliação' : 'avaliações'})</span>
                </span>
              </div>
            </div>
          </div>
          <div className="hidden md:block text-right text-xs text-white/90 max-w-sm space-y-1 font-medium">
            <p className="flex items-center justify-end gap-1"><MapPin className="w-3.5 h-3.5 text-[#ebdcd0] shrink-0" /> {storeInfo.address}</p>
          </div>
        </div>
      </div>

      {/* PWA Installation Banner */}
      <div className="bg-[#fbf9f5] border-b border-[#ebdcd0] py-3 px-4 md:px-8">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center space-x-3 text-left">
            <div className="w-9 h-9 rounded-xl bg-[#a38e74] flex items-center justify-center text-white font-black text-xs shadow-sm shrink-0 uppercase">
              G
            </div>
            <div>
              <h4 className="text-xs font-black text-gray-900 uppercase tracking-wider">Instalar Portal Gestto</h4>
              <p className="text-[10px] md:text-[11px] text-gray-500 font-semibold leading-normal">
                {isInstallable 
                  ? 'Adicione este portal à sua tela inicial para agendamentos rápidos e acompanhamento em tempo real.'
                  : 'Para instalar o Gestto no seu celular, abra esta página fora do iFrame em seu navegador móvel e clique no menu de instalação.'
                }
              </p>
            </div>
          </div>
          {isInstallable ? (
            <button 
              onClick={promptInstall}
              className="bg-[#a38e74] hover:bg-[#8f7b62] text-white text-[10px] font-black uppercase tracking-wider px-4 py-2 rounded-xl transition-all shadow-sm cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Instalar</span>
            </button>
          ) : (
            <a 
              href={window.location.href}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white border border-[#ebdcd0] hover:bg-gray-50 text-[#a38e74] text-[10px] font-black uppercase tracking-wider px-3.5 py-2 rounded-xl transition-all shadow-xs cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Nova Guia</span>
            </a>
          )}
        </div>
      </div>

      {/* Main Tabbed Navigation bar */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-20 shadow-xs">
        <div className="max-w-6xl mx-auto px-4 md:px-8 flex items-center space-x-6">
          <button
            onClick={() => { setActiveTab('booking'); setBookingStep(1); }}
            className={`py-4 px-1 border-b-2 font-bold text-xs uppercase tracking-wider transition-colors relative cursor-pointer ${activeTab === 'booking' ? 'border-[#a38e74] text-[#a38e74]' : 'border-transparent text-gray-500 hover:text-gray-900'}`}
          >
            Agendar Atendimento
            {activeTab === 'booking' && <motion.div layoutId="activeTabUnderline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#a38e74]" />}
          </button>
          <button
            onClick={() => { setActiveTab('appointments'); }}
            className={`py-4 px-1 border-b-2 font-bold text-xs uppercase tracking-wider transition-colors relative cursor-pointer ${activeTab === 'appointments' ? 'border-[#a38e74] text-[#a38e74]' : 'border-transparent text-gray-500 hover:text-gray-900'}`}
          >
            Meus Agendamentos
            {activeTab === 'appointments' && <motion.div layoutId="activeTabUnderline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#a38e74]" />}
          </button>
          <button
            onClick={() => { setActiveTab('reviews'); }}
            className={`py-4 px-1 border-b-2 font-bold text-xs uppercase tracking-wider transition-colors relative cursor-pointer ${activeTab === 'reviews' ? 'border-[#a38e74] text-[#a38e74]' : 'border-transparent text-gray-500 hover:text-gray-900'}`}
          >
            Avaliações e Depoimentos
            {activeTab === 'reviews' && <motion.div layoutId="activeTabUnderline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#a38e74]" />}
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="max-w-6xl mx-auto px-4 md:px-8 py-8">
        <AnimatePresence mode="wait">
          
          {/* TAB 1: Booking Wizard */}
          {activeTab === 'booking' && (
            <motion.div
              key="bookingTab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
              className="space-y-6 text-left"
            >
              
              {/* Wizard Steps indicator */}
              {bookingStep < 5 && (
                <div className="bg-white border border-gray-200 rounded-2xl p-4 md:p-6 flex items-center justify-between md:justify-start md:space-x-12">
                  <div className="flex items-center space-x-3">
                    <span className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-colors ${bookingStep >= 1 ? 'bg-[#a38e74] text-white' : 'bg-gray-100 text-gray-400'}`}>1</span>
                    <span className="hidden sm:inline font-bold text-xs uppercase tracking-wider text-gray-700">Serviços</span>
                  </div>
                  <ChevronRight className="hidden md:block w-4 h-4 text-gray-300" />
                  <div className="flex items-center space-x-3">
                    <span className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-colors ${bookingStep >= 2 ? 'bg-[#a38e74] text-white' : 'bg-gray-100 text-gray-400'}`}>2</span>
                    <span className="hidden sm:inline font-bold text-xs uppercase tracking-wider text-gray-700">Profissional</span>
                  </div>
                  <ChevronRight className="hidden md:block w-4 h-4 text-gray-300" />
                  <div className="flex items-center space-x-3">
                    <span className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-colors ${bookingStep >= 3 ? 'bg-[#a38e74] text-white' : 'bg-gray-100 text-gray-400'}`}>3</span>
                    <span className="hidden sm:inline font-bold text-xs uppercase tracking-wider text-gray-700">Data & Hora</span>
                  </div>
                  <ChevronRight className="hidden md:block w-4 h-4 text-gray-300" />
                  <div className="flex items-center space-x-3">
                    <span className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-colors ${bookingStep >= 4 ? 'bg-[#a38e74] text-white' : 'bg-gray-100 text-gray-400'}`}>4</span>
                    <span className="hidden sm:inline font-bold text-xs uppercase tracking-wider text-gray-700">Resumo</span>
                  </div>
                </div>
              )}

              {/* STEP 1: Services Catalog */}
              {bookingStep === 1 && (
                <div className="space-y-6">

                  {/* Modality Selector: In-Salon vs At-Home */}
                  <div className="bg-white border border-gray-200 rounded-3xl p-5 md:p-6 shadow-xs space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-wider text-[#a38e74]">Modalidade de Atendimento</span>
                        <h3 className="text-base font-extrabold text-gray-900 mt-0.5">Onde você prefere ser atendido?</h3>
                      </div>
                      <span className="text-xs text-gray-500 font-semibold">
                        {serviceLocation === 'home' ? '🏠 Profissional vai até você' : '🏢 Você vai até o local'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Option 1: At Salon / Clinic */}
                      <div
                        onClick={() => setServiceLocation('clinic')}
                        className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-start space-x-3.5 relative ${
                          serviceLocation === 'clinic'
                            ? 'border-[#a38e74] bg-[#fbf9f5] ring-2 ring-[#a38e74]/10 shadow-xs'
                            : 'border-gray-200 bg-white hover:border-gray-300'
                        }`}
                      >
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          serviceLocation === 'clinic' ? 'bg-[#a38e74] text-white' : 'bg-gray-100 text-gray-500'
                        }`}>
                          <Building2 className="w-5 h-5" />
                        </div>
                        <div className="flex-1 text-left space-y-1">
                          <div className="flex items-center justify-between">
                            <h4 className="font-extrabold text-sm text-gray-900">No Estabelecimento / Salão</h4>
                            <span className="text-[10px] bg-green-100 text-green-800 font-bold px-2 py-0.5 rounded-full">Sem Taxa</span>
                          </div>
                          <p className="text-xs text-gray-500 leading-relaxed font-medium">
                            Atendimento presencial com estrutura completa em: <strong className="text-gray-700">{storeInfo.address}</strong>
                          </p>
                        </div>
                      </div>

                      {/* Option 2: At Home / Residence */}
                      <div
                        onClick={() => setServiceLocation('home')}
                        className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-start space-x-3.5 relative ${
                          serviceLocation === 'home'
                            ? 'border-amber-600 bg-amber-50/50 ring-2 ring-amber-500/10 shadow-xs'
                            : 'border-gray-200 bg-white hover:border-gray-300'
                        }`}
                      >
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          serviceLocation === 'home' ? 'bg-amber-600 text-white' : 'bg-gray-100 text-gray-500'
                        }`}>
                          <Home className="w-5 h-5" />
                        </div>
                        <div className="flex-1 text-left space-y-1">
                          <div className="flex items-center justify-between">
                            <h4 className="font-extrabold text-sm text-gray-900 flex items-center gap-1.5">
                              <span>A Domicílio (Em Minha Residência)</span>
                              <span className="text-[10px] bg-amber-100 text-amber-900 font-extrabold px-2 py-0.5 rounded-full">VIP Delivery</span>
                            </h4>
                          </div>
                          <p className="text-xs text-gray-500 leading-relaxed font-medium">
                            O profissional liberal vai até sua casa com kit esterilizado e equipamentos (manicure, estética, etc.).
                          </p>
                          <div className="flex items-center gap-2 pt-1 text-[11px] text-amber-800 font-bold">
                            <Car className="w-3.5 h-3.5" />
                            <span>Taxa de deslocamento: {effectiveTravelFee > 0 ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(effectiveTravelFee) : 'Inclusa'}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Residential Address Form when Home Service is chosen */}
                    {serviceLocation === 'home' && (
                      <div className="bg-amber-50/60 border border-amber-200 rounded-2xl p-5 space-y-4 text-left">
                        <div className="flex items-start justify-between gap-2 border-b border-amber-200/60 pb-3">
                          <div className="flex items-center space-x-2">
                            <MapPin className="w-5 h-5 text-amber-700 shrink-0" />
                            <div>
                              <h4 className="text-xs font-black uppercase tracking-wider text-amber-950">Endereço para Atendimento a Domicílio</h4>
                              <p className="text-[11px] text-amber-800 font-medium">Informe onde o profissional deve comparecer no dia do agendamento.</p>
                            </div>
                          </div>
                          <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-full">
                            Kit Higienizado & Autoclave
                          </span>
                        </div>

                        {addressError && (
                          <div className="bg-red-50 border border-red-200 p-2.5 rounded-xl text-xs text-red-600 font-semibold flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>{addressError}</span>
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-6 gap-3.5">
                          {/* CEP with auto-complete */}
                          <div className="sm:col-span-2">
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-700 mb-1">CEP</label>
                            <div className="relative flex items-center">
                              <input
                                type="text"
                                placeholder="00000-000"
                                maxLength={9}
                                className="w-full text-xs px-3 py-2.5 bg-white border border-gray-300 rounded-xl focus:border-amber-600 outline-none font-bold text-gray-800"
                                value={clientAddress.cep}
                                onChange={e => handleCepLookup(e.target.value)}
                              />
                              {loadingCep && (
                                <Loader2 className="w-4 h-4 text-amber-600 animate-spin absolute right-3" />
                              )}
                            </div>
                            <span className="text-[9px] text-gray-500 font-medium">Digite o CEP para buscar rua e bairro</span>
                          </div>

                          {/* Rua */}
                          <div className="sm:col-span-3">
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-700 mb-1">Logradouro / Rua</label>
                            <input
                              type="text"
                              required
                              placeholder="Ex: Av. Paulista, Rua das Flores"
                              className="w-full text-xs px-3 py-2.5 bg-white border border-gray-300 rounded-xl focus:border-amber-600 outline-none font-medium text-gray-800"
                              value={clientAddress.street}
                              onChange={e => {
                                setClientAddress({ ...clientAddress, street: e.target.value });
                                setAddressError('');
                              }}
                            />
                          </div>

                          {/* Número */}
                          <div className="sm:col-span-1">
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-700 mb-1">Número</label>
                            <input
                              type="text"
                              required
                              placeholder="123"
                              className="w-full text-xs px-3 py-2.5 bg-white border border-gray-300 rounded-xl focus:border-amber-600 outline-none font-bold text-gray-800"
                              value={clientAddress.number}
                              onChange={e => {
                                setClientAddress({ ...clientAddress, number: e.target.value });
                                setAddressError('');
                              }}
                            />
                          </div>

                          {/* Complemento */}
                          <div className="sm:col-span-2">
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-700 mb-1">Complemento (Opcional)</label>
                            <input
                              type="text"
                              placeholder="Apto 42, Bloco B, Casa 2"
                              className="w-full text-xs px-3 py-2.5 bg-white border border-gray-300 rounded-xl focus:border-amber-600 outline-none font-medium text-gray-800"
                              value={clientAddress.complement}
                              onChange={e => setClientAddress({ ...clientAddress, complement: e.target.value })}
                            />
                          </div>

                          {/* Bairro */}
                          <div className="sm:col-span-2">
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-700 mb-1">Bairro</label>
                            <input
                              type="text"
                              placeholder="Centro, Jardim América"
                              className="w-full text-xs px-3 py-2.5 bg-white border border-gray-300 rounded-xl focus:border-amber-600 outline-none font-medium text-gray-800"
                              value={clientAddress.neighborhood}
                              onChange={e => setClientAddress({ ...clientAddress, neighborhood: e.target.value })}
                            />
                          </div>

                          {/* Cidade */}
                          <div className="sm:col-span-2">
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-700 mb-1">Cidade / UF</label>
                            <input
                              type="text"
                              placeholder="São Paulo - SP"
                              className="w-full text-xs px-3 py-2.5 bg-white border border-gray-300 rounded-xl focus:border-amber-600 outline-none font-medium text-gray-800"
                              value={clientAddress.city}
                              onChange={e => setClientAddress({ ...clientAddress, city: e.target.value })}
                            />
                          </div>

                          {/* Ponto de Referência */}
                          <div className="sm:col-span-6">
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-700 mb-1">Ponto de Referência / Instruções de Acesso</label>
                            <input
                              type="text"
                              placeholder="Ex: Próximo à padaria, interfone 201, portaria 24 horas, avisar na entrada..."
                              className="w-full text-xs px-3 py-2.5 bg-white border border-gray-300 rounded-xl focus:border-amber-600 outline-none font-medium text-gray-800"
                              value={clientAddress.reference}
                              onChange={e => setClientAddress({ ...clientAddress, reference: e.target.value })}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Search and Category Filters */}
                  <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch">
                    <div className="relative flex items-center flex-1">
                      <Search className="absolute left-4 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        placeholder="Pesquisar por algum serviço..."
                        className="w-full text-xs pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-2xl outline-none focus:border-[#a38e74] font-medium text-gray-800 shadow-xs"
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                      />
                    </div>
                    
                    {/* Category Carousel Filter */}
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
                      {categories.map(cat => (
                        <button
                          key={cat}
                          onClick={() => setSelectedCategory(cat)}
                          className={`px-4 py-2 text-[11px] font-bold uppercase tracking-wider rounded-xl transition-all border shrink-0 cursor-pointer ${selectedCategory === cat ? 'bg-[#a38e74] border-[#a38e74] text-white shadow-xs' : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'}`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Services Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredServices.map(srv => {
                      const isSelected = selectedServices.some(s => s.id === srv.id);
                      return (
                        <div
                          key={srv.id}
                          onClick={() => handleToggleService(srv)}
                          className={`bg-white p-5 rounded-3xl border transition-all cursor-pointer flex justify-between gap-4 shadow-xs relative overflow-hidden group ${isSelected ? 'border-[#a38e74] ring-2 ring-[#a38e74]/10' : 'border-gray-200 hover:border-gray-300'}`}
                        >
                          {isSelected && (
                            <div className="absolute top-0 right-0 w-12 h-12 bg-[#a38e74] text-white flex items-center justify-center rounded-bl-3xl">
                              <Check className="w-4 h-4" />
                            </div>
                          )}
                          
                          <div className="flex-1 space-y-1 text-left pr-4">
                            <div className="flex items-center gap-2">
                              <span className="text-[9px] uppercase font-bold tracking-wider text-[#a38e74] bg-[#fbf9f5] border border-[#ebdcd0]/60 px-2 py-0.5 rounded-md">{srv.unit_type || 'Geral'}</span>
                              {srv.service_location === 'home_only' ? (
                                <span className="text-[9px] uppercase font-bold tracking-wider text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md flex items-center gap-1">
                                  <Home className="w-2.5 h-2.5" /> A Domicílio
                                </span>
                              ) : srv.service_location === 'both' ? (
                                <span className="text-[9px] uppercase font-bold tracking-wider text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                                  Salão & Domicílio
                                </span>
                              ) : null}
                            </div>
                            <h4 className="font-bold text-gray-900 text-sm pt-1 line-clamp-1 group-hover:text-[#a38e74] transition-colors">{srv.name}</h4>
                            <p className="text-xs text-gray-500 font-medium line-clamp-2 leading-relaxed">{srv.description || 'Profissionalismo, atenção e técnicas premium aplicadas neste atendimento exclusivo.'}</p>
                          </div>

                          <div className="shrink-0 flex flex-col justify-end items-end space-y-1 border-l border-gray-100 pl-4">
                            <span className="text-xs text-gray-400 font-semibold flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> 45 min</span>
                            <span className="text-base font-black text-gray-950">
                              {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(srv.unit_price)}
                            </span>
                          </div>
                        </div>
                      );
                    })}

                    {filteredServices.length === 0 && (
                      <div className="col-span-full bg-white p-12 text-center rounded-3xl border border-gray-200">
                        <Scissors className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                        <h4 className="font-bold text-gray-800 text-sm">Nenhum serviço encontrado</h4>
                        <p className="text-xs text-gray-400 mt-1">Busque por outro termo ou selecione uma categoria diferente.</p>
                      </div>
                    )}
                  </div>

                  {/* Bottom Multi-selection sticky bar */}
                  {selectedServices.length > 0 && (
                    <motion.div 
                      initial={{ y: 50, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      className="fixed bottom-4 left-4 right-4 md:left-1/2 md:right-auto md:transform md:-translate-x-1/2 md:w-full md:max-w-xl bg-gray-950 text-white rounded-3xl p-4 flex items-center justify-between shadow-2xl z-40 border border-white/10"
                    >
                      <div className="text-left">
                        <div className="flex items-center gap-2">
                          <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                            {selectedServices.length} {selectedServices.length === 1 ? 'Serviço' : 'Serviços'}
                          </p>
                          {serviceLocation === 'home' && (
                            <span className="text-[9px] bg-amber-500/20 text-amber-300 font-bold px-1.5 py-0.5 rounded">
                              + Taxa Visita: {effectiveTravelFee > 0 ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(effectiveTravelFee) : 'Grátis'}
                            </span>
                          )}
                        </div>
                        <p className="text-lg font-black mt-0.5">
                          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(grandTotal)}
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          if (serviceLocation === 'home') {
                            if (!clientAddress.street || !clientAddress.number || !clientAddress.city) {
                              setAddressError('Por favor, informe seu endereço (Rua, Número e Cidade) para atendimento a domicílio.');
                              window.scrollTo({ top: 300, behavior: 'smooth' });
                              return;
                            }
                          }
                          setBookingStep(2);
                        }}
                        className="bg-[#a38e74] hover:bg-[#8f7b62] text-white px-6 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <span>Avançar</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </motion.div>
                  )}
                </div>
              )}

              {/* STEP 2: Choose Specialist */}
              {bookingStep === 2 && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between pb-3 border-b border-gray-200">
                    <h3 className="font-extrabold text-base text-gray-900">Selecione o Especialista</h3>
                    <button
                      onClick={() => setBookingStep(1)}
                      className="text-xs font-bold text-gray-500 hover:text-gray-900 cursor-pointer"
                    >
                      Voltar para Serviços
                    </button>
                  </div>

                  {/* Any Specialist Premium Card */}
                  <div
                    onClick={() => { setSelectedProfessional(null); setBookingStep(3); }}
                    className={`p-6 rounded-3xl border transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs relative overflow-hidden group bg-[#fbf9f5] ${selectedProfessional === null ? 'border-[#a38e74] ring-2 ring-[#a38e74]/10' : 'border-gray-200 hover:border-gray-300'}`}
                  >
                    <div className="absolute top-0 right-0 w-32 h-32 bg-[#a38e74]/5 rounded-full blur-2xl pointer-events-none"></div>
                    <div className="flex items-center space-x-4 relative z-10">
                      <div className="w-14 h-14 rounded-full bg-[#a38e74] flex items-center justify-center text-white shrink-0">
                        <Sparkles className="w-6 h-6 animate-pulse" />
                      </div>
                      <div className="text-left space-y-0.5">
                        <h4 className="font-bold text-gray-900 text-sm group-hover:text-[#a38e74] transition-colors">Qualquer Profissional</h4>
                        <p className="text-xs text-gray-500 font-medium">Recomendado para obter a maior disponibilidade de horários no dia escolhido.</p>
                      </div>
                    </div>
                    <button className="bg-white border border-gray-200 group-hover:border-[#a38e74] group-hover:bg-[#a38e74] group-hover:text-white px-5 py-2.5 rounded-xl font-bold text-[10px] uppercase tracking-wider shrink-0 transition-all cursor-pointer text-gray-700">
                      Escolher Qualquer
                    </button>
                  </div>

                  {/* Specialist grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {(() => {
                      const eligibleProfessionals = professionals.filter(prof => {
                        // Modality compatibility
                        if (serviceLocation === 'home') {
                          if (prof.service_modes === 'clinic_only' || prof.home_service_enabled === 0) {
                            return false;
                          }
                        } else if (serviceLocation === 'clinic') {
                          if (prof.service_modes === 'home_only') {
                            return false;
                          }
                        }

                        if (selectedServices.length === 0) return true;
                        return selectedServices.every(service => {
                          const idsStr = service.professional_ids;
                          if (!idsStr || idsStr === '[]') return true;
                          try {
                            const allowedIds: number[] = typeof idsStr === 'string' ? JSON.parse(idsStr) : idsStr;
                            if (allowedIds.length === 0) return true;
                            return allowedIds.includes(prof.id);
                          } catch (e) {
                            return true;
                          }
                        });
                      });

                      if (eligibleProfessionals.length === 0) {
                        return (
                          <div className="col-span-2 text-center py-8 text-sm text-gray-500 italic bg-gray-50/50 rounded-2xl border border-dashed border-gray-100">
                            {serviceLocation === 'home'
                              ? 'Nenhum especialista atende a domicílio para os serviços selecionados.'
                              : 'Nenhum especialista disponível para os serviços selecionados.'}
                          </div>
                        );
                      }

                      return eligibleProfessionals.map(prof => {
                        const isSelected = selectedProfessional?.id === prof.id;
                        return (
                          <div
                            key={prof.id}
                            onClick={() => { setSelectedProfessional(prof); setBookingStep(3); }}
                            className={`bg-white p-5 rounded-3xl border transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs relative ${isSelected ? 'border-[#a38e74] ring-2 ring-[#a38e74]/10' : 'border-gray-200 hover:border-gray-300'}`}
                          >
                            <div className="flex items-center space-x-3.5 text-left">
                              {prof.avatar_url ? (
                                <img
                                  src={prof.avatar_url}
                                  alt={prof.name}
                                  className="w-12 h-12 rounded-full object-cover border border-gray-100 shrink-0"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <div className="shrink-0 w-12 h-12 rounded-full bg-gradient-to-tr from-[#ebdcd0] to-[#dfd3c3] text-[#5c4f3c] font-black flex items-center justify-center text-xs shadow-inner shrink-0">
                                  {prof.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                                </div>
                              )}
                              <div className="space-y-1">
                                <h4 className="font-bold text-gray-900 text-xs sm:text-sm">{prof.name}</h4>
                                <p className="text-[10px] sm:text-xs text-[#a38e74] font-bold uppercase tracking-wider">{prof.role}</p>
                                <div className="flex items-center gap-1">
                                  <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                                  <span className="text-[10px] font-bold text-gray-600">{prof.rating.toFixed(1)}</span>
                                </div>
                                <div className="flex flex-wrap items-center gap-1 pt-0.5">
                                  {prof.service_modes === 'home_only' ? (
                                    <span className="text-[9px] bg-amber-100 text-amber-900 font-extrabold px-1.5 py-0.5 rounded flex items-center gap-1">
                                      <Home className="w-2.5 h-2.5" /> Somente Domicílio
                                    </span>
                                  ) : prof.home_service_enabled !== 0 && prof.service_modes !== 'clinic_only' ? (
                                    <span className="text-[9px] bg-emerald-50 text-emerald-800 font-bold px-1.5 py-0.5 rounded flex items-center gap-1">
                                      <Home className="w-2.5 h-2.5" /> Atende a Domicílio
                                    </span>
                                  ) : (
                                    <span className="text-[9px] bg-gray-100 text-gray-600 font-bold px-1.5 py-0.5 rounded flex items-center gap-1">
                                      <Building2 className="w-2.5 h-2.5" /> Somente no Salão
                                    </span>
                                  )}
                                  {serviceLocation === 'home' && prof.default_travel_fee !== undefined && prof.default_travel_fee !== null && Number(prof.default_travel_fee) > 0 && (
                                    <span className="text-[9px] bg-amber-50 text-amber-800 font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5">
                                      <Car className="w-2.5 h-2.5" /> Taxa: R$ {Number(prof.default_travel_fee).toFixed(2)}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            
                            <button className={`px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer shrink-0 self-end sm:self-center ${isSelected ? 'bg-[#a38e74] text-white' : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200'}`}>
                              {isSelected ? 'Selecionado' : 'Escolher'}
                            </button>
                          </div>
                        );
                      });
                    })()}
                  </div>
                </div>
              )}

              {/* STEP 3: Choose Date & Time */}
              {bookingStep === 3 && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between pb-3 border-b border-gray-200">
                    <h3 className="font-extrabold text-base text-gray-900">Selecione a Data e Horário</h3>
                    <button
                      onClick={() => setBookingStep(2)}
                      className="text-xs font-bold text-gray-500 hover:text-gray-900 cursor-pointer"
                    >
                      Voltar para Profissional
                    </button>
                  </div>

                  {/* Custom Touch Horizontal dates slider */}
                  <div className="space-y-2">
                    <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider">Escolha um Dia</label>
                    <div className="flex gap-2.5 overflow-x-auto pb-3 pt-1 max-w-full">
                      {next14Days.map(day => {
                        const isSelected = selectedDate === day.dayStr;
                        return (
                          <button
                            key={day.dayStr}
                            onClick={() => setSelectedDate(day.dayStr)}
                            className={`flex flex-col items-center justify-between p-3.5 w-18 h-24 rounded-2xl transition-all border shrink-0 cursor-pointer ${isSelected ? 'bg-[#a38e74] border-[#a38e74] text-white shadow-md shadow-amber-100' : 'bg-white border-gray-200 text-gray-700 hover:border-gray-300'}`}
                          >
                            <span className="text-[10px] font-bold uppercase tracking-wider opacity-85">{day.dayName}</span>
                            <span className="text-xl font-black tracking-tight">{day.dayNum}</span>
                            <span className="text-[9px] font-bold uppercase tracking-wide opacity-80">{day.monthName}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Available Time Slots segmented by periods */}
                  {selectedDate && (
                    <div className="space-y-4">
                      
                      {/* Period Tabs Selector */}
                      <div className="flex items-center gap-2 border-b border-gray-100 pb-2">
                        <button
                          onClick={() => setSelectedPeriod('manha')}
                          className={`pb-2 px-1 text-[11px] font-bold uppercase tracking-wider relative cursor-pointer ${selectedPeriod === 'manha' ? 'text-[#a38e74]' : 'text-gray-400'}`}
                        >
                          Manhã ({manhaSlots.length})
                          {selectedPeriod === 'manha' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#a38e74]" />}
                        </button>
                        <button
                          onClick={() => setSelectedPeriod('tarde')}
                          className={`pb-2 px-1 text-[11px] font-bold uppercase tracking-wider relative cursor-pointer ${selectedPeriod === 'tarde' ? 'text-[#a38e74]' : 'text-gray-400'}`}
                        >
                          Tarde ({tardeSlots.length})
                          {selectedPeriod === 'tarde' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#a38e74]" />}
                        </button>
                        <button
                          onClick={() => setSelectedPeriod('noite')}
                          className={`pb-2 px-1 text-[11px] font-bold uppercase tracking-wider relative cursor-pointer ${selectedPeriod === 'noite' ? 'text-[#a38e74]' : 'text-gray-400'}`}
                        >
                          Noite ({noiteSlots.length})
                          {selectedPeriod === 'noite' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#a38e74]" />}
                        </button>
                      </div>

                      {loadingSlots ? (
                        <p className="text-xs text-gray-500 animate-pulse py-4">Procurando horários livres em tempo real...</p>
                      ) : isShopClosed ? (
                        <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl text-xs text-amber-700 font-semibold text-center">
                          O estabelecimento encontra-se fechado na data escolhida. Escolha outro dia!
                        </div>
                      ) : availableSlots.length === 0 ? (
                        <div className="p-4 bg-gray-50 border border-gray-200 rounded-2xl text-xs text-gray-500 font-semibold text-center">
                          Infelizmente não há mais horários vagos neste dia. Tente outro!
                        </div>
                      ) : (
                        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
                          {selectedPeriod === 'manha' && manhaSlots.map(slot => (
                            <button
                              key={slot}
                              onClick={() => { setSelectedSlot(slot); setBookingStep(4); }}
                              className={`p-3 rounded-xl text-xs font-black transition-all border cursor-pointer ${selectedSlot === slot ? 'bg-[#a38e74] text-white border-[#a38e74] shadow-sm' : 'bg-white text-gray-800 hover:bg-gray-100 border-gray-200'}`}
                            >
                              {slot}
                            </button>
                          ))}
                          {selectedPeriod === 'tarde' && tardeSlots.map(slot => (
                            <button
                              key={slot}
                              onClick={() => { setSelectedSlot(slot); setBookingStep(4); }}
                              className={`p-3 rounded-xl text-xs font-black transition-all border cursor-pointer ${selectedSlot === slot ? 'bg-[#a38e74] text-white border-[#a38e74] shadow-sm' : 'bg-white text-gray-800 hover:bg-gray-100 border-gray-200'}`}
                            >
                              {slot}
                            </button>
                          ))}
                          {selectedPeriod === 'noite' && noiteSlots.map(slot => (
                            <button
                              key={slot}
                              onClick={() => { setSelectedSlot(slot); setBookingStep(4); }}
                              className={`p-3 rounded-xl text-xs font-black transition-all border cursor-pointer ${selectedSlot === slot ? 'bg-[#a38e74] text-white border-[#a38e74] shadow-sm' : 'bg-white text-gray-800 hover:bg-gray-100 border-gray-200'}`}
                            >
                              {slot}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* STEP 4: Checkout Summary */}
              {bookingStep === 4 && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between pb-3 border-b border-gray-200">
                    <h3 className="font-extrabold text-base text-gray-900">Resumo e Confirmação</h3>
                    <button
                      onClick={() => setBookingStep(3)}
                      className="text-xs font-bold text-gray-500 hover:text-gray-900 cursor-pointer"
                    >
                      Alterar Data/Hora
                    </button>
                  </div>

                  <form onSubmit={handleBookAppointment} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    
                    {/* Left: Summary Cards (7 cols) */}
                    <div className="lg:col-span-7 space-y-4 text-left">
                      
                      {/* Services list */}
                      <div className="bg-white p-6 rounded-3xl border border-gray-200 space-y-4">
                        <h4 className="font-bold text-xs text-gray-400 uppercase tracking-wider flex items-center gap-1.5"><Scissors className="w-4 h-4 text-[#a38e74]" /> Atendimentos Escolhidos</h4>
                        <div className="divide-y divide-gray-100">
                          {selectedServices.map(srv => (
                            <div key={srv.id} className="py-3 flex items-center justify-between gap-3 first:pt-0 last:pb-0">
                              <div>
                                <h5 className="font-bold text-gray-900 text-xs sm:text-sm">{srv.name}</h5>
                                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{srv.unit_type}</p>
                              </div>
                              <span className="font-bold text-gray-950 text-sm">
                                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(srv.unit_price)}
                              </span>
                            </div>
                          ))}
                        </div>
                        
                        <div className="border-t border-gray-100 pt-4 space-y-1.5">
                          <div className="flex items-center justify-between text-xs text-gray-500 font-semibold">
                            <span>Subtotal dos Serviços</span>
                            <span>{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalAmount)}</span>
                          </div>
                          {serviceLocation === 'home' && (
                            <div className="flex items-center justify-between text-xs text-amber-800 font-bold">
                              <span className="flex items-center gap-1.5">
                                <Car className="w-3.5 h-3.5" />
                                Taxa de Deslocamento
                              </span>
                              <span>
                                {effectiveTravelFee > 0
                                  ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(effectiveTravelFee)
                                  : 'Inclusa (Grátis)'}
                              </span>
                            </div>
                          )}
                          <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                            <span className="font-black text-xs text-gray-700 uppercase tracking-wider">Total Geral</span>
                            <span className="font-black text-xl text-gray-950">
                              {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(grandTotal)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Modality & Location Address Summary Card */}
                      {serviceLocation === 'home' ? (
                        <div className="bg-amber-50/70 border border-amber-200 rounded-3xl p-5 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-black uppercase tracking-wider text-amber-950 flex items-center gap-1.5">
                              <Home className="w-4 h-4 text-amber-700" />
                              Atendimento a Domicílio (Residencial)
                            </span>
                            <span className="text-[10px] font-bold bg-amber-200 text-amber-950 px-2.5 py-0.5 rounded-full">
                              Visita no seu endereço
                            </span>
                          </div>
                          <div className="text-xs space-y-0.5">
                            <p className="font-bold text-gray-900">
                              {clientAddress.street}, {clientAddress.number}
                              {clientAddress.complement ? ` (${clientAddress.complement})` : ''}
                            </p>
                            <p className="text-gray-600">
                              {clientAddress.neighborhood}, {clientAddress.city} {clientAddress.cep ? `• CEP: ${clientAddress.cep}` : ''}
                            </p>
                            {clientAddress.reference && (
                              <p className="text-[11px] text-amber-900 bg-amber-100/70 p-2 rounded-xl mt-2 font-medium">
                                🧭 <strong>Referência:</strong> {clientAddress.reference}
                              </p>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="bg-gray-50 border border-gray-200 rounded-3xl p-5 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-black uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
                              <Building2 className="w-4 h-4 text-[#a38e74]" />
                              No Estabelecimento / Salão
                            </span>
                            <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                              Sem Taxa de Deslocamento
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-gray-600 flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                            {storeInfo.address}
                          </p>
                        </div>
                      )}

                      {/* Specialist and Date */}
                      <div className="bg-white p-6 rounded-3xl border border-gray-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5 border-b sm:border-b-0 sm:border-r border-gray-100 pb-3 sm:pb-0 sm:pr-4">
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1"><User className="w-3.5 h-3.5 text-[#a38e74]" /> Profissional</span>
                          <div className="flex items-center space-x-2">
                            {selectedProfessional ? (
                              <>
                                <img src={selectedProfessional.avatar_url} alt={selectedProfessional.name} className="w-8 h-8 rounded-full object-cover shrink-0" referrerPolicy="no-referrer" />
                                <div>
                                  <p className="font-bold text-gray-900 text-xs">{selectedProfessional.name}</p>
                                  <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider leading-none">{selectedProfessional.role}</p>
                                </div>
                              </>
                            ) : (
                              <>
                                <div className="w-8 h-8 rounded-full bg-[#fbf9f5] text-[#a38e74] flex items-center justify-center shrink-0 border border-[#ebdcd0]"><Sparkles className="w-4 h-4" /></div>
                                <div>
                                  <p className="font-bold text-gray-900 text-xs">Qualquer Profissional</p>
                                  <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider leading-none">Menor tempo de espera</p>
                                </div>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="space-y-1.5 pl-0 sm:pl-2">
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-[#a38e74]" /> Data e Horário</span>
                          <div>
                            <p className="font-bold text-gray-900 text-xs">
                              {selectedDate.split('-').reverse().join('/')} às {selectedSlot}
                            </p>
                            <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider leading-none">Confirmado em tempo real</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right: Notes & Confirm Action (5 cols) */}
                    <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-gray-200 text-left space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Comentários ou Observações (Opcional)</label>
                        <textarea
                          placeholder="Ex: 'Gostaria de lavar o cabelo' ou 'Prefiro corte mais curto nas laterais'..."
                          className="w-full text-xs p-3.5 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:border-[#a38e74] focus:bg-white transition-all font-medium text-gray-800 h-24 resize-none"
                          value={bookingNote}
                          onChange={e => setBookingNote(e.target.value)}
                        />
                      </div>

                      <div className="p-3.5 bg-emerald-50 rounded-2xl border border-emerald-100 flex items-start gap-2.5">
                        <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                        <p className="text-[11px] text-emerald-800 leading-relaxed font-semibold">
                          Seu agendamento será confirmado de forma instantânea. Em caso de reagendamento ou cancelamento, utilize seu painel online.
                        </p>
                      </div>

                      <button
                        type="submit"
                        className="w-full bg-[#a38e74] hover:bg-[#8f7b62] text-white font-bold py-4 rounded-2xl transition-all shadow-md flex items-center justify-center space-x-2 text-xs uppercase tracking-wider cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Confirmar Agendamento</span>
                      </button>
                    </div>

                  </form>
                </div>
              )}

              {/* STEP 5: Success Digital Voucher */}
              {bookingStep === 5 && (
                <div className="max-w-xl mx-auto space-y-6">
                  
                  {/* Digital Voucher Card */}
                  <div id="voucher-card" className="bg-white rounded-3xl border border-gray-200 overflow-hidden shadow-xl text-center text-left">
                    <div className="bg-[#a38e74] text-white p-8 relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl transform translate-x-12 -translate-y-12"></div>
                      <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center text-white mx-auto mb-4">
                        <Check className="w-6 h-6 stroke-[3]" />
                      </div>
                      <h3 className="text-xl font-black uppercase tracking-wider">Agendamento Confirmado!</h3>
                      <p className="text-xs text-white/90 mt-1 font-semibold">Seu cupom digital de agendamento está salvo no seu histórico.</p>
                    </div>

                    <div className="p-6 md:p-8 space-y-6 text-left">
                      
                      {/* Store detail */}
                      <div className="flex items-center space-x-3.5 pb-4 border-b border-gray-100">
                        <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center text-gray-700 font-bold uppercase shrink-0">
                          {storeInfo.name.charAt(0)}
                        </div>
                        <div>
                          <h4 className="font-extrabold text-gray-900 text-sm">{storeInfo.name}</h4>
                          <p className="text-xs text-gray-400 flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" /> {storeInfo.address}</p>
                        </div>
                      </div>

                      {/* Booking detail */}
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-[#a38e74]" /> Data</span>
                          <p className="font-bold text-gray-900 text-xs sm:text-sm">{selectedDate.split('-').reverse().join('/')}</p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-[#a38e74]" /> Horário</span>
                          <p className="font-bold text-gray-900 text-xs sm:text-sm">{selectedSlot}</p>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1"><User className="w-3.5 h-3.5 text-[#a38e74]" /> Profissional</span>
                        <p className="font-bold text-gray-900 text-xs sm:text-sm">
                          {selectedProfessional ? selectedProfessional.name : 'Qualquer Profissional'}
                        </p>
                      </div>

                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1"><Scissors className="w-3.5 h-3.5 text-[#a38e74]" /> Atendimentos</span>
                        <p className="font-bold text-gray-900 text-xs sm:text-sm">
                          {selectedServices.map(s => s.name).join(', ')}
                        </p>
                      </div>

                      {/* Modality in Voucher */}
                      <div className="p-3.5 rounded-2xl border space-y-2 bg-gray-50/80 border-gray-200">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Modalidade do Serviço</span>
                          {serviceLocation === 'home' ? (
                            <span className="text-[9px] font-extrabold uppercase bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full flex items-center gap-1">
                              <Home className="w-2.5 h-2.5" /> A Domicílio (Residência)
                            </span>
                          ) : (
                            <span className="text-[9px] font-extrabold uppercase bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full flex items-center gap-1">
                              <Building2 className="w-2.5 h-2.5" /> No Estabelecimento
                            </span>
                          )}
                        </div>

                        {serviceLocation === 'home' ? (
                          <div className="space-y-1 text-xs">
                            <p className="font-bold text-gray-900">
                              {clientAddress.street}, {clientAddress.number}{clientAddress.complement ? ` (${clientAddress.complement})` : ''} - {clientAddress.neighborhood}, {clientAddress.city}
                            </p>
                            {clientAddress.reference && (
                              <p className="text-[11px] text-gray-500 font-medium">🧭 Ref: {clientAddress.reference}</p>
                            )}
                            <div className="pt-2 flex items-center justify-between text-xs font-bold border-t border-gray-200/60">
                              <span className="text-gray-500">Valor Total c/ Deslocamento:</span>
                              <span className="text-gray-950 font-black">
                                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(grandTotal)}
                              </span>
                            </div>
                            <div className="pt-1">
                              <a
                                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${clientAddress.street}, ${clientAddress.number}, ${clientAddress.neighborhood}, ${clientAddress.city}`)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-800"
                              >
                                <MapPin className="w-3.5 h-3.5" />
                                <span>Ver Localização no Google Maps</span>
                              </a>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1 text-xs">
                            <p className="font-semibold text-gray-700">{storeInfo.address}</p>
                            <div className="pt-1 flex items-center justify-between text-xs font-bold border-t border-gray-200/60">
                              <span className="text-gray-500">Valor Total:</span>
                              <span className="text-gray-950 font-black">
                                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalAmount)}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Barcode lookalike */}
                      <div className="pt-4 border-t border-dashed border-gray-200 text-center space-y-2">
                        <div className="h-10 bg-gradient-to-r from-gray-950 via-gray-400 to-gray-950 mx-auto w-4/5 opacity-20"></div>
                        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">G-APPT-VOUCHER-{createdAppointmentId || '1540'}</p>
                      </div>

                    </div>
                  </div>

                  {/* Actions buttons */}
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <a
                        href={getGoogleCalendarLink()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-bold py-3.5 rounded-2xl transition-all shadow-xs flex items-center justify-center space-x-2 text-xs uppercase tracking-wider"
                      >
                        <Calendar className="w-4 h-4 text-blue-500" />
                        <span>Adicionar à Agenda</span>
                      </a>

                      <a
                        href={getWhatsAppShareLink()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full bg-[#25d366] hover:bg-[#20ba5a] text-white font-bold py-3.5 rounded-2xl transition-all shadow-xs flex items-center justify-center space-x-2 text-xs uppercase tracking-wider"
                      >
                        <MessageSquare className="w-4 h-4 fill-current" />
                        <span>Confirmar no Zap</span>
                      </a>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <button
                        onClick={handlePrintVoucher}
                        className="w-full bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-bold py-3.5 rounded-2xl transition-all shadow-xs flex items-center justify-center space-x-2 text-xs uppercase tracking-wider cursor-pointer"
                      >
                        <Download className="w-4 h-4 text-gray-500" />
                        <span>Imprimir Cupom</span>
                      </button>

                      <button
                        onClick={() => {
                          setSelectedServices([]);
                          setSelectedProfessional(null);
                          setSelectedDate('');
                          setSelectedSlot('');
                          setBookingStep(1);
                        }}
                        className="w-full bg-[#a38e74] hover:bg-[#8f7b62] text-white font-bold py-3.5 rounded-2xl transition-all shadow-md flex items-center justify-center space-x-2 text-xs uppercase tracking-wider cursor-pointer"
                      >
                        <Scissors className="w-4 h-4" />
                        <span>Novo Agendamento</span>
                      </button>
                    </div>
                  </div>

                </div>
              )}

            </motion.div>
          )}

          {/* TAB 2: My Appointments History */}
          {activeTab === 'appointments' && (
            <motion.div
              key="appointmentsTab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
              className="space-y-6 text-left"
            >
              <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-xs space-y-4">
                <div className="flex items-center space-x-2.5 pb-4 border-b border-gray-100">
                  <Calendar className="w-5 h-5 text-[#a38e74]" />
                  <h3 className="font-extrabold text-base text-gray-900">Histórico de Atendimentos</h3>
                </div>

                <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
                  {appointments.map(appt => {
                    const [year, month, day] = appt.date.split('-');
                    const isUpcoming = new Date(`${appt.date}T${appt.time || '00:00'}`) >= new Date();
                    const isConfirmed = appt.status === 'Confirmado' || appt.status === 'Confirmed';
                    const isScheduled = appt.status === 'Scheduled' || appt.status === 'Agendado' || appt.status === '';
                    const isCompleted = appt.status === 'Completed' || appt.status === 'Concluído';
                    const isCancelled = appt.status === 'Cancelled' || appt.status === 'Cancelado';
                    
                    return (
                      <div key={appt.id} className="p-5 rounded-2xl border border-gray-100 hover:border-gray-200 transition-colors bg-gray-50/50 space-y-3 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-1.5 flex-1">
                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-wider ${
                              isCompleted ? 'bg-teal-100 text-teal-800' : 
                              isConfirmed ? 'bg-green-100 text-green-800' : 
                              isCancelled ? 'bg-red-100 text-red-800' : 
                              'bg-blue-100 text-blue-800'
                            }`}>
                              {isConfirmed ? 'Confirmado' : isCompleted ? 'Concluído' : isCancelled ? 'Cancelado' : 'Agendado'}
                            </span>
                            {isUpcoming && (isScheduled || isConfirmed) && (
                              <span className="bg-[#a38e74]/15 text-[#a38e74] text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md flex items-center gap-1">
                                <Clock className="w-2.5 h-2.5 animate-pulse" />
                                Próximo
                              </span>
                            )}
                            {appt.service_location === 'home' ? (
                              <span className="bg-amber-100 text-amber-900 text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md flex items-center gap-1">
                                <Home className="w-2.5 h-2.5" /> A Domicílio
                              </span>
                            ) : (
                              <span className="bg-gray-100 text-gray-700 text-[8px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md flex items-center gap-1">
                                <Building2 className="w-2.5 h-2.5" /> No Estabelecimento
                              </span>
                            )}
                          </div>
                          
                          <h4 className="text-sm font-extrabold text-gray-900 leading-snug">{appt.description}</h4>
                          
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                            <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-gray-400 shrink-0" /> {day}/{month}/{year}</span>
                            <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-gray-400 shrink-0" /> {appt.time}</span>
                            {appt.professional_name && (
                              <span className="flex items-center gap-1 font-semibold text-gray-700"><User className="w-3.5 h-3.5 text-gray-400 shrink-0" /> {appt.professional_name}</span>
                            )}
                          </div>

                          {appt.service_location === 'home' && appt.client_address && (() => {
                            let addr: any = appt.client_address;
                            if (typeof addr === 'string') {
                              try { addr = JSON.parse(addr); } catch (e) { /* ignore */ }
                            }
                            const isObj = typeof addr === 'object' && addr !== null;
                            const addrObj = isObj ? (addr as Record<string, any>) : null;
                            const addrStr = addrObj
                              ? `${addrObj.street || ''}, ${addrObj.number || ''}${addrObj.complement ? ` (${addrObj.complement})` : ''} - ${addrObj.neighborhood || ''}, ${addrObj.city || ''}`
                              : String(addr);
                            return (
                              <div className="bg-amber-50/70 border border-amber-200/60 p-2.5 rounded-xl text-xs space-y-1 mt-2">
                                <p className="font-bold text-amber-950 flex items-center gap-1">
                                  <MapPin className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                                  <span>{addrStr}</span>
                                </p>
                                {addrObj && addrObj.reference && (
                                  <p className="text-[11px] text-amber-800 font-medium">🧭 Ref: {addrObj.reference}</p>
                                )}
                                {appt.travel_fee !== undefined && appt.travel_fee !== null && Number(appt.travel_fee) > 0 && (
                                  <p className="text-[11px] text-amber-900 font-bold flex items-center gap-1">
                                    <Car className="w-3 h-3" />
                                    <span>Taxa de deslocamento: R$ {Number(appt.travel_fee).toFixed(2)}</span>
                                  </p>
                                )}
                              </div>
                            );
                          })()}
                        </div>

                        {/* WhatsApp support CTA */}
                        <div className="shrink-0">
                          <a
                            href={`https://wa.me/55${storeInfo.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(`Olá! Gostaria de ajuda com meu agendamento do dia ${day}/${month}/${year} às ${appt.time} para ${appt.description}`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 hover:border-gray-300 font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            <span>Remarcar / Suporte</span>
                          </a>
                        </div>
                      </div>
                    );
                  })}

                  {appointments.length === 0 && (
                    <div className="text-center py-12 text-gray-400 space-y-2">
                      <Smile className="w-10 h-10 text-gray-300 mx-auto" />
                      <h4 className="font-bold text-gray-800 text-sm">Nenhum agendamento encontrado</h4>
                      <p className="text-xs">Você ainda não realizou agendamentos pelo portal.</p>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* TAB 3: Reviews page */}
          {activeTab === 'reviews' && (
            <motion.div
              key="reviewsTab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start text-left"
            >
              
              {/* Left Column: Post a Review (5 cols) */}
              <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-gray-200 shadow-xs space-y-5 text-left">
                <div className="space-y-1">
                  <h3 className="font-extrabold text-base text-gray-900">Deixe sua Avaliação</h3>
                  <p className="text-xs text-gray-500 font-medium leading-relaxed">Sua opinião é vital para mantermos o padrão de excelência de nossos especialistas.</p>
                </div>

                {reviewSuccess && (
                  <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-2xl flex items-start gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <p className="text-xs text-emerald-800 font-bold">Obrigado! Sua avaliação foi publicada com sucesso!</p>
                  </div>
                )}

                <form onSubmit={handleSubmitReview} className="space-y-4">
                  {/* Rating Stars Picker */}
                  <div className="space-y-1.5">
                    <span className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider">Como foi sua experiência?</span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map(star => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setUserReview({ ...userReview, rating: star })}
                          className="p-1 focus:outline-none transition-all hover:scale-110 cursor-pointer"
                        >
                          <Star className={`w-7 h-7 ${star <= userReview.rating ? 'text-amber-400 fill-amber-400' : 'text-gray-200'}`} />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Comment */}
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">Comentário ou Testemunho</label>
                    <textarea
                      required
                      placeholder="Conte para nós o que achou dos profissionais, ambiente, higiene e atendimento..."
                      className="w-full text-xs p-3.5 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:border-[#a38e74] focus:bg-white transition-all font-medium text-gray-800 h-28 resize-none"
                      value={userReview.comment}
                      onChange={e => setUserReview({ ...userReview, comment: e.target.value })}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmittingReview}
                    className="w-full bg-[#a38e74] hover:bg-[#8f7b62] text-white font-bold py-3.5 rounded-xl transition-all shadow-md flex items-center justify-center space-x-2 text-xs uppercase tracking-wider cursor-pointer"
                  >
                    {isSubmittingReview ? <span>Publicando...</span> : (
                      <>
                        <MessageSquare className="w-4 h-4" />
                        <span>Publicar Avaliação</span>
                      </>
                    )}
                  </button>
                </form>
              </div>

              {/* Right Column: List of reviews (7 cols) */}
              <div className="lg:col-span-7 bg-white p-6 rounded-3xl border border-gray-200 shadow-xs space-y-6 text-left">
                
                {/* Aggregate Star Header */}
                <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                  <div className="flex items-center space-x-3.5">
                    <div className="text-4xl font-black text-gray-900 tracking-tight leading-none">{averageRating}</div>
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map(star => (
                          <Star 
                            key={star} 
                            className={`w-4 h-4 ${star <= Math.round(Number(averageRating)) ? 'text-amber-400 fill-amber-400' : 'text-gray-200'}`} 
                          />
                        ))}
                      </div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider leading-none">Média baseada em {reviews.length} avaliações</p>
                    </div>
                  </div>
                </div>

                {/* Reviews comment list */}
                <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
                  {reviews.map(rev => (
                    <div key={rev.id} className="p-4 rounded-2xl border border-gray-50 bg-gray-50/20 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center space-x-2">
                          <div className="w-7 h-7 rounded-full bg-stone-100 text-stone-600 flex items-center justify-center font-bold text-[10px]">
                            {rev.patient_name ? rev.patient_name[0].toUpperCase() : 'C'}
                          </div>
                          <span className="font-extrabold text-xs text-gray-900">{rev.patient_name}</span>
                        </div>
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map(s => (
                            <Star 
                              key={s} 
                              className={`w-3.5 h-3.5 ${s <= rev.rating ? 'text-amber-400 fill-amber-400' : 'text-gray-200'}`} 
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-gray-600 leading-relaxed font-semibold italic">"{rev.comment}"</p>
                    </div>
                  ))}

                  {reviews.length === 0 && (
                    <div className="text-center py-12 text-gray-400">
                      <Award className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                      <p className="text-xs font-bold">Nenhuma avaliação cadastrada ainda.</p>
                      <p className="text-[10px] text-gray-400">Seja o primeiro a contar como foi sua visita!</p>
                    </div>
                  )}
                </div>

              </div>

            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 py-8 text-center text-xs text-gray-500 font-medium">
        <p>© 2026 {storeInfo.name}. Plataforma premium powered by Gestto.</p>
      </footer>
    </div>
  );
}
