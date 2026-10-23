import { useState, useEffect } from 'react';
import { CatalogItem, Professional } from '../types';
import { Plus, Trash2, Edit3, Package as PackageIcon, Syringe, UserCheck, Star, Briefcase, MessageSquare, Upload, Image as ImageIcon, Home, Building2, MapPin, Car, Clock } from 'lucide-react';
import NotificationBell from '../components/NotificationBell';

interface Review {
  id: number;
  patient_name: string;
  rating: number;
  comment: string;
  created_at?: string;
}

export default function Catalog() {
  const [activeSubTab, setActiveSubTab] = useState<'catalog' | 'professionals' | 'reviews'>('catalog');
  
  // Catalog Items state
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<Partial<CatalogItem>>({
    type: 'service',
    name: '',
    description: '',
    unit_price: 0,
    unit_type: 'sessão',
    stock: undefined,
    service_location: 'both',
    home_travel_fee: 0
  });
  const [editingId, setEditingId] = useState<number | null>(null);

  // Professionals state
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [showProfForm, setShowProfForm] = useState(false);
  const [profName, setProfName] = useState('');
  const [profRole, setProfRole] = useState('');
  const [profAvatar, setProfAvatar] = useState('');
  const [profCommission, setProfCommission] = useState('0');
  const [profCapacity, setProfCapacity] = useState('1');
  const [profServiceModes, setProfServiceModes] = useState<'both' | 'clinic_only' | 'home_only'>('both');
  const [profHomeEnabled, setProfHomeEnabled] = useState(true);
  const [profTravelFee, setProfTravelFee] = useState('15');
  const [profHomeRadius, setProfHomeRadius] = useState('Toda a cidade e região');
  const [profHomeBuffer, setProfHomeBuffer] = useState('30');
  const [profEditingId, setProfEditingId] = useState<number | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Reviews state
  const [reviews, setReviews] = useState<Review[]>([]);

  const toggleProfessionalForService = (profId: number) => {
    const currentIds: number[] = formData.professional_ids ? 
      (typeof formData.professional_ids === 'string' ? JSON.parse(formData.professional_ids) : formData.professional_ids) 
      : [];
    let newIds: number[];
    if (currentIds.includes(profId)) {
      newIds = currentIds.filter(id => id !== profId);
    } else {
      newIds = [...currentIds, profId];
    }
    setFormData({ ...formData, professional_ids: JSON.stringify(newIds) });
  };

  useEffect(() => {
    fetchItems();
    fetchProfessionals();
    fetchReviews();
  }, []);

  const fetchItems = async () => {
    try {
      const res = await fetch('/api/catalog');
      const data = await res.json();
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error loading catalog items:', err);
    }
  };

  const fetchProfessionals = async () => {
    try {
      const res = await fetch('/api/professionals');
      const data = await res.json();
      setProfessionals(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error loading professionals:', err);
    }
  };

  const fetchReviews = async () => {
    try {
      const res = await fetch('/api/reviews');
      const data = await res.json();
      setReviews(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error loading reviews:', err);
    }
  };

  // Catalog Handlers
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      await fetch(`/api/catalog/${editingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
    } else {
      await fetch('/api/catalog', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
    }
    
    setFormData({ type: 'service', name: '', description: '', unit_price: 0, unit_type: 'sessão', stock: undefined, professional_ids: '[]' });
    setEditingId(null);
    setShowForm(false);
    fetchItems();
  };

  const handleEdit = (item: CatalogItem) => {
    setFormData(item);
    setEditingId(item.id);
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (confirm('Tem certeza que deseja excluir este item?')) {
      await fetch(`/api/catalog/${id}`, { method: 'DELETE' });
      fetchItems();
    }
  };

  // Professionals Handlers
  const handleProfSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = {
      name: profName,
      role: profRole,
      avatar_url: profAvatar || null,
      rating: 5.0,
      commission_percentage: Number(profCommission) || 0,
      max_concurrent_clients: Number(profCapacity) || 1,
      service_modes: profServiceModes,
      home_service_enabled: profHomeEnabled ? 1 : 0,
      default_travel_fee: Number(profTravelFee) || 0,
      home_service_radius: profHomeRadius || 'Toda a cidade e região',
      home_buffer_minutes: Number(profHomeBuffer) || 30
    };

    if (profEditingId) {
      await fetch(`/api/professionals/${profEditingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
    } else {
      await fetch('/api/professionals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
    }

    setProfName('');
    setProfRole('');
    setProfAvatar('');
    setProfCommission('0');
    setProfCapacity('1');
    setProfServiceModes('both');
    setProfHomeEnabled(true);
    setProfTravelFee('15');
    setProfHomeRadius('Toda a cidade e região');
    setProfHomeBuffer('30');
    setProfEditingId(null);
    setShowProfForm(false);
    fetchProfessionals();
  };

  const handleProfEdit = (prof: Professional) => {
    setProfName(prof.name);
    setProfRole(prof.role);
    setProfAvatar(prof.avatar_url || '');
    setProfCommission(String(prof.commission_percentage || 0));
    setProfCapacity(String(prof.max_concurrent_clients || 1));
    setProfServiceModes(prof.service_modes || 'both');
    setProfHomeEnabled(prof.home_service_enabled !== undefined ? Boolean(prof.home_service_enabled) : true);
    setProfTravelFee(String(prof.default_travel_fee !== undefined ? prof.default_travel_fee : 15));
    setProfHomeRadius(prof.home_service_radius || 'Toda a cidade e região');
    setProfHomeBuffer(String(prof.home_buffer_minutes || 30));
    setProfEditingId(prof.id);
    setShowProfForm(true);
  };

  const handlePayCommission = async (prof: Professional) => {
    const acc = prof.accumulated_commission || 0;
    if (acc <= 0) {
      alert('Nenhum valor acumulado para este profissional.');
      return;
    }
    const fmtAcc = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(acc);
    if (confirm(`Deseja registrar o pagamento de ${fmtAcc} em comissão acumulada para ${prof.name}? Isso gerará uma saída no financeiro.`)) {
      try {
        const res = await fetch(`/api/professionals/${prof.id}/pay-commission`, {
          method: 'POST'
        });
        if (res.ok) {
          alert('Comissão paga e registrada no financeiro com sucesso!');
          fetchProfessionals();
        } else {
          const errData = await res.json();
          alert(`Erro: ${errData.error}`);
        }
      } catch (err) {
        console.error('Error paying commission:', err);
        alert('Erro ao processar o pagamento da comissão.');
      }
    }
  };

  const handleProfDelete = async (id: number) => {
    if (confirm('Tem certeza que deseja excluir este profissional?')) {
      await fetch(`/api/professionals/${id}`, { method: 'DELETE' });
      fetchProfessionals();
    }
  };

  // Handle Photo Upload via Form
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const formData = new FormData();
    formData.append('photo', file);

    setIsUploading(true);
    try {
      const res = await fetch('/api/professionals/upload', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (data.url) {
        setProfAvatar(data.url);
      } else {
        alert('Erro ao fazer upload da imagem.');
      }
    } catch (err) {
      console.error('Error uploading photo:', err);
      alert('Falha na conexão ao fazer upload da foto.');
    } finally {
      setIsUploading(false);
    }
  };

  // Review deletion handler
  const handleDeleteReview = async (id: number) => {
    if (confirm('Tem certeza que deseja remover esta avaliação permanentemente? Ela não será mais exibida para seus clientes no portal.')) {
      try {
        await fetch(`/api/reviews/${id}`, { method: 'DELETE' });
        fetchReviews();
      } catch (err) {
        console.error('Error deleting review:', err);
      }
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      <header className="mb-6 md:mb-8 flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4">
        <div className="flex justify-between items-center w-full sm:w-auto">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">Catálogo & Equipe</h2>
            <p className="text-sm md:text-base text-gray-500 mt-1">Gerencie os serviços, produtos, profissionais e avaliações dos clientes</p>
          </div>
          <div className="sm:hidden">
            <NotificationBell />
          </div>
        </div>
        
        <div className="flex items-center space-x-3 md:space-x-4 w-full sm:w-auto">
          <div className="hidden sm:block">
            <NotificationBell />
          </div>
          
          {activeSubTab === 'catalog' && (
            <button 
              onClick={() => {
                setShowForm(!showForm);
                if (showForm) {
                  setEditingId(null);
                  setFormData({ type: 'service', name: '', description: '', unit_price: 0, unit_type: 'sessão', stock: undefined, professional_ids: '[]' });
                }
              }}
              className="flex-1 sm:flex-none flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 md:px-5 py-2 md:py-2.5 rounded-xl transition-colors font-medium text-sm md:text-base shadow-sm"
            >
              <Plus className="w-4 h-4 md:w-5 md:h-5" />
              <span>Novo Item</span>
            </button>
          )}

          {activeSubTab === 'professionals' && (
            <button 
              onClick={() => {
                setShowProfForm(!showProfForm);
                if (showProfForm) {
                  setProfEditingId(null);
                  setProfName('');
                  setProfRole('');
                  setProfAvatar('');
                }
              }}
              className="flex-1 sm:flex-none flex items-center justify-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 md:px-5 py-2 md:py-2.5 rounded-xl transition-colors font-medium text-sm md:text-base shadow-sm"
            >
              <Plus className="w-4 h-4 md:w-5 md:h-5" />
              <span>Novo Profissional</span>
            </button>
          )}
        </div>
      </header>

      {/* Modern Pill Subtabs Layout */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-gray-100/80 backdrop-blur rounded-2xl mb-6 max-w-lg">
        <button
          onClick={() => {
            setActiveSubTab('catalog');
            setShowForm(false);
            setShowProfForm(false);
          }}
          className={`flex-1 py-2 px-3 text-xs font-bold uppercase tracking-wider rounded-xl transition-all ${
            activeSubTab === 'catalog'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          <div className="flex items-center justify-center space-x-1.5">
            <PackageIcon className="w-3.5 h-3.5" />
            <span>Serviços & Produtos</span>
          </div>
        </button>
        <button
          onClick={() => {
            setActiveSubTab('professionals');
            setShowForm(false);
            setShowProfForm(false);
          }}
          className={`flex-1 py-2 px-3 text-xs font-bold uppercase tracking-wider rounded-xl transition-all ${
            activeSubTab === 'professionals'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          <div className="flex items-center justify-center space-x-1.5">
            <UserCheck className="w-3.5 h-3.5" />
            <span>Equipe / Profissionais</span>
          </div>
        </button>
        <button
          onClick={() => {
            setActiveSubTab('reviews');
            setShowForm(false);
            setShowProfForm(false);
            fetchReviews();
          }}
          className={`flex-1 py-2 px-3 text-xs font-bold uppercase tracking-wider rounded-xl transition-all ${
            activeSubTab === 'reviews'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          <div className="flex items-center justify-center space-x-1.5">
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Avaliações</span>
          </div>
        </button>
      </div>

      {/* Catalog items panel view */}
      {activeSubTab === 'catalog' && (
        <>
          {showForm && (
            <div className="bg-white p-4 md:p-6 rounded-2xl shadow-sm border border-gray-100 mb-6 md:mb-8">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">{editingId ? 'Editar Item' : 'Cadastrar Item'}</h3>
              <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
                  <select className="w-full p-2.5 border border-gray-300 rounded-xl bg-white outline-none focus:border-blue-500" value={formData.type} onChange={e => {
                    const newType = e.target.value as 'service'|'product';
                    setFormData({
                      ...formData, 
                      type: newType,
                      unit_type: newType === 'product' ? 'unidade' : 'sessão',
                      stock: newType === 'product' ? 0 : undefined
                    });
                  }}>
                    <option value="service">Serviço</option>
                    <option value="product">Produto (ex: Botox, Ácido)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nome</label>
                  <input type="text" required className="w-full p-2.5 border border-gray-300 rounded-xl focus:border-blue-500 outline-none" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
                  <input type="text" className="w-full p-2.5 border border-gray-300 rounded-xl focus:border-blue-500 outline-none" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Preço Unitário (R$)</label>
                  <input type="number" step="0.01" required className="w-full p-2.5 border border-gray-300 rounded-xl focus:border-blue-500 outline-none" value={formData.unit_price} onChange={e => setFormData({...formData, unit_price: parseFloat(e.target.value)})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Unidade de Medida</label>
                  <select className="w-full p-2.5 border border-gray-300 rounded-xl bg-white outline-none focus:border-blue-500" value={formData.unit_type} onChange={e => setFormData({...formData, unit_type: e.target.value})}>
                    <option value="sessão">Sessão</option>
                    <option value="unidade">Unidade</option>
                    <option value="ml">ml (Mililitro)</option>
                    <option value="pacote">Pacote</option>
                  </select>
                </div>
                {formData.type === 'service' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Onde este serviço é realizado?</label>
                    <select 
                      className="w-full p-2.5 border border-gray-300 rounded-xl bg-white outline-none focus:border-blue-500 font-medium text-gray-800"
                      value={formData.service_location || 'both'}
                      onChange={e => setFormData({ ...formData, service_location: e.target.value as any })}
                    >
                      <option value="both">✨ Presencial e a Domicílio (Ambos)</option>
                      <option value="clinic_only">🏢 Apenas no Estabelecimento / Salão</option>
                      <option value="home_only">🏠 Apenas a Domicílio (Home Care / Manicure)</option>
                    </select>
                  </div>
                )}
                 {formData.type === 'product' && (
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Quantidade em Estoque</label>
                    <input 
                      type="number" 
                      min="0" 
                      required
                      placeholder="Ex: 50" 
                      className="w-full p-2.5 border border-gray-300 rounded-xl focus:border-blue-500 outline-none" 
                      value={formData.stock !== undefined && formData.stock !== null ? formData.stock : 0} 
                      onChange={e => setFormData({...formData, stock: parseInt(e.target.value) || 0})} 
                    />
                  </div>
                )}
                {formData.type === 'service' && (
                  <div className="md:col-span-2 border-t border-gray-100 pt-4 mt-2">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Profissionais equivalentes que realizam este serviço</label>
                    {professionals.length === 0 ? (
                      <p className="text-sm text-gray-400 italic">Nenhum profissional cadastrado.</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                        {professionals.map(p => {
                          const currentIds: number[] = formData.professional_ids ? 
                            (typeof formData.professional_ids === 'string' ? JSON.parse(formData.professional_ids) : formData.professional_ids) 
                            : [];
                          const isChecked = currentIds.includes(p.id);
                          return (
                            <label key={p.id} className="flex items-center space-x-3 p-2 border border-gray-100 rounded-xl hover:bg-gray-50 cursor-pointer transition-all">
                              <input 
                                type="checkbox" 
                                checked={isChecked} 
                                onChange={() => toggleProfessionalForService(p.id)}
                                className="rounded text-blue-600 focus:ring-blue-500 h-4 w-4"
                              />
                              <div className="flex items-center space-x-2">
                                {p.avatar_url ? (
                                  <img src={p.avatar_url} referrerPolicy="no-referrer" className="w-6 h-6 rounded-full object-cover" />
                                ) : (
                                  <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-[10px] font-bold text-gray-600">
                                    {p.name.charAt(0)}
                                  </div>
                                )}
                                <div className="text-left">
                                  <span className="font-medium text-xs text-gray-800 block leading-tight">{p.name}</span>
                                  <span className="text-[10px] text-gray-400 block leading-none">{p.role}</span>
                                </div>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    )}
                    <p className="text-[11px] text-gray-400 mt-2">
                      * Se nenhum profissional for selecionado, todos os profissionais serão considerados aptos a realizar o serviço.
                    </p>
                  </div>
                )}
                <div className="md:col-span-2 flex justify-end mt-2">
                  <button type="submit" className="w-full md:w-auto bg-gray-900 text-white px-6 py-2.5 rounded-xl font-medium hover:bg-gray-800 transition-colors">
                    Salvar Item
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <ul className="divide-y divide-gray-50">
              {items.map(item => (
                <li key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 hover:bg-gray-50/50 transition-colors gap-4">
                  <div className="flex items-center space-x-3 md:space-x-4">
                    <div className="shrink-0 w-10 h-10 md:w-12 md:h-12 bg-blue-50 rounded-full flex items-center justify-center text-blue-600">
                      {item.type === 'service' ? <Syringe className="w-5 h-5 md:w-6 md:h-6" /> : <PackageIcon className="w-5 h-5 md:w-6 md:h-6" />}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm md:text-base font-semibold text-gray-900 truncate">{item.name}</h4>
                      <p className="text-xs md:text-sm text-gray-500 truncate">{item.description}</p>
                      {item.type === 'product' && (
                        <span className={`inline-flex items-center mt-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          item.stock !== undefined && item.stock !== null && item.stock > 0 
                            ? 'bg-green-50 text-green-700 border border-green-200' 
                            : 'bg-red-50 text-red-700 border border-red-200'
                        }`}>
                          Estoque: {item.stock !== undefined && item.stock !== null ? `${item.stock} ${item.unit_type}` : 'Sem estoque'}
                        </span>
                      )}
                      {item.type === 'service' && (
                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                          <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            item.service_location === 'home_only'
                              ? 'bg-amber-100 text-amber-800 border border-amber-200'
                              : item.service_location === 'clinic_only'
                              ? 'bg-blue-100 text-blue-800 border border-blue-200'
                              : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          }`}>
                            {item.service_location === 'home_only' ? (
                              <><Home className="w-3 h-3" /> A Domicílio</>
                            ) : item.service_location === 'clinic_only' ? (
                              <><Building2 className="w-3 h-3" /> No Salão/Clínica</>
                            ) : (
                              <><Home className="w-3 h-3" /> No Salão & Domicílio</>
                            )}
                          </span>

                          {(() => {
                            const profIds: number[] = item.professional_ids ? 
                              (typeof item.professional_ids === 'string' ? JSON.parse(item.professional_ids) : item.professional_ids) 
                              : [];
                            if (profIds.length === 0) {
                              return <span className="text-[10px] text-gray-400 italic">Todos os profissionais</span>;
                            }
                            const names = professionals
                              .filter(p => profIds.includes(p.id))
                              .map(p => p.name.split(' ')[0]);
                            if (names.length === 0) return null;
                            return (
                              <span className="text-[10px] text-emerald-700 bg-emerald-50/80 px-2 py-0.5 rounded-md border border-emerald-100 font-semibold">
                                Prof: {names.join(', ')}
                              </span>
                            );
                          })()}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-6 sm:w-1/3">
                    <div className="text-right">
                      <p className="text-sm md:text-base font-semibold text-gray-900">
                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.unit_price)}
                      </p>
                      <p className="text-xs text-gray-500">por {item.unit_type}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button onClick={() => handleEdit(item)} className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                        <Edit3 className="w-4 h-4 md:w-5 md:h-5" />
                      </button>
                      <button onClick={() => handleDelete(item.id)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                        <Trash2 className="w-4 h-4 md:w-5 md:h-5" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
              {items.length === 0 && (
                <li className="p-8 text-center text-gray-500">Nenhum item cadastrado.</li>
              )}
            </ul>
          </div>
        </>
      )}

      {/* Professionals panel view */}
      {activeSubTab === 'professionals' && (
        <>
          {showProfForm && (
            <div className="bg-white p-4 md:p-6 rounded-2xl shadow-sm border border-emerald-100 bg-emerald-50/5 mb-6 md:mb-8">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">{profEditingId ? 'Editar Profissional' : 'Cadastrar Profissional'}</h3>
              <form onSubmit={handleProfSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4 md:gap-6">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">Nome Completo</label>
                  <input 
                    type="text" 
                    required 
                    placeholder="Ex: Dra. Mariana Vasconcelos" 
                    className="w-full p-2.5 border border-gray-300 rounded-xl focus:border-emerald-500 outline-none text-sm font-medium" 
                    value={profName} 
                    onChange={e => setProfName(e.target.value)} 
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">Área de Atuação / Especialidade</label>
                  <input 
                    type="text" 
                    required 
                    placeholder="Ex: Biomédica Esteta, Cabeleireira, Manicure" 
                    className="w-full p-2.5 border border-gray-300 rounded-xl focus:border-emerald-500 outline-none text-sm font-medium" 
                    value={profRole} 
                    onChange={e => setProfRole(e.target.value)} 
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">Comissão (%)</label>
                  <input 
                    type="number" 
                    min="0"
                    max="100"
                    step="0.1"
                    required
                    placeholder="Ex: 20" 
                    className="w-full p-2.5 border border-gray-300 rounded-xl focus:border-emerald-500 outline-none text-sm font-medium" 
                    value={profCommission} 
                    onChange={e => setProfCommission(e.target.value)} 
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1" title="Quantos clientes este profissional pode atender simultaneamente">Capacidade (Clientes Simultâneos)</label>
                  <input 
                    type="number" 
                    min="1"
                    max="20"
                    required
                    placeholder="Ex: 1" 
                    className="w-full p-2.5 border border-gray-300 rounded-xl focus:border-emerald-500 outline-none text-sm font-medium" 
                    value={profCapacity} 
                    onChange={e => setProfCapacity(e.target.value)} 
                  />
                </div>
                
                {/* Home Service Configuration */}
                <div className="md:col-span-4 bg-amber-50/70 border border-amber-200/90 rounded-2xl p-4 space-y-4 text-left">
                  <div className="flex items-center space-x-2">
                    <Home className="w-5 h-5 text-amber-700 shrink-0" />
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-amber-950">Atendimento a Domicílio (Profissional Liberal / Manicure / Home Care)</h4>
                      <p className="text-[11px] text-amber-800">Configure se este profissional atende na residência do cliente e as taxas de deslocamento</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1">Modalidade</label>
                      <select
                        className="w-full p-2.5 bg-white border border-gray-300 rounded-xl text-xs font-semibold text-gray-800 outline-none focus:border-amber-500"
                        value={profServiceModes}
                        onChange={e => {
                          const val = e.target.value as any;
                          setProfServiceModes(val);
                          if (val === 'clinic_only') setProfHomeEnabled(false);
                          else setProfHomeEnabled(true);
                        }}
                      >
                        <option value="both">✨ Na Clínica/Salão & Domicílio</option>
                        <option value="clinic_only">🏢 Apenas no Salão/Clínica</option>
                        <option value="home_only">🏠 Apenas a Domicílio (Home Care)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1">Taxa de Deslocamento (R$)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.50"
                        placeholder="Ex: 15.00"
                        className="w-full p-2.5 bg-white border border-gray-300 rounded-xl text-xs font-semibold text-gray-800 outline-none focus:border-amber-500"
                        value={profTravelFee}
                        onChange={e => setProfTravelFee(e.target.value)}
                        disabled={profServiceModes === 'clinic_only'}
                      />
                      <span className="text-[10px] text-gray-400">Valor de deslocamento adicionado à visita</span>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1">Tempo de Deslocamento (min)</label>
                      <input
                        type="number"
                        min="0"
                        step="5"
                        placeholder="Ex: 30"
                        className="w-full p-2.5 bg-white border border-gray-300 rounded-xl text-xs font-semibold text-gray-800 outline-none focus:border-amber-500"
                        value={profHomeBuffer}
                        onChange={e => setProfHomeBuffer(e.target.value)}
                        disabled={profServiceModes === 'clinic_only'}
                      />
                      <span className="text-[10px] text-gray-400">Buffer para o trajeto na agenda</span>
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1">Bairros e Regiões Atendidas</label>
                      <input
                        type="text"
                        placeholder="Ex: Atende em toda a cidade, centro e bairros da Zona Sul"
                        className="w-full p-2.5 bg-white border border-gray-300 rounded-xl text-xs font-semibold text-gray-800 outline-none focus:border-amber-500"
                        value={profHomeRadius}
                        onChange={e => setProfHomeRadius(e.target.value)}
                        disabled={profServiceModes === 'clinic_only'}
                      />
                    </div>
                  </div>
                </div>

                {/* Advanced File Upload for Professional Image */}
                <div className="md:col-span-4">
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Foto de Perfil do Profissional</label>
                  
                  <div className="flex flex-col sm:flex-row items-center gap-5 p-4 border-2 border-dashed border-gray-200 rounded-2xl bg-gray-50/50 hover:bg-gray-50 transition-colors">
                    {profAvatar ? (
                      <div className="relative shrink-0">
                        <img 
                          src={profAvatar} 
                          alt="Avatar preview" 
                          className="w-20 h-20 rounded-full object-cover border-2 border-white shadow-md" 
                          referrerPolicy="no-referrer"
                        />
                        <button
                          type="button"
                          onClick={() => setProfAvatar('')}
                          className="absolute -top-1 -right-1 bg-red-600 hover:bg-red-700 text-white rounded-full p-1 shadow-sm transition-colors cursor-pointer"
                          title="Remover foto"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 border border-gray-200 shrink-0">
                        <ImageIcon className="w-8 h-8" />
                      </div>
                    )}
                    
                    <div className="flex-1 text-center sm:text-left">
                      <p className="text-sm font-semibold text-gray-700">Carregar foto do dispositivo</p>
                      <p className="text-xs text-gray-400 mt-1 mb-3">Selecione uma imagem quadrada (JPG, PNG) para melhor resultado.</p>
                      
                      <div className="relative inline-block">
                        <input
                          type="file"
                          id="file-upload"
                          accept="image/*"
                          className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                          onChange={handlePhotoUpload}
                          disabled={isUploading}
                        />
                        <label
                          htmlFor="file-upload"
                          className={`inline-flex items-center space-x-2 bg-white border border-gray-300 hover:border-emerald-500 hover:text-emerald-600 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer shadow-xs transition-all ${isUploading ? 'opacity-50 pointer-events-none' : ''}`}
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>{isUploading ? 'Enviando...' : 'Fazer Upload de Foto'}</span>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="md:col-span-4 flex justify-end mt-2">
                  <button type="submit" className="w-full md:w-auto bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2.5 rounded-xl font-semibold text-sm transition-colors">
                    Salvar Profissional
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <ul className="divide-y divide-gray-50">
              {professionals.map(prof => {
                const initials = prof.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
                const isHomeService = prof.service_modes !== 'clinic_only' && prof.home_service_enabled !== 0;
                return (
                  <li key={prof.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-5 hover:bg-gray-50/50 transition-colors gap-4">
                    <div className="flex items-center space-x-3 md:space-x-4">
                      {prof.avatar_url ? (
                        <img 
                          src={prof.avatar_url} 
                          alt={prof.name} 
                          referrerPolicy="no-referrer"
                          className="shrink-0 w-12 h-12 rounded-full object-cover border border-gray-200" 
                        />
                      ) : (
                        <div className="shrink-0 w-12 h-12 rounded-full bg-gradient-to-tr from-[#ebdcd0] to-[#dfd3c3] text-[#5c4f3c] font-black flex items-center justify-center text-sm shadow-inner">
                          {initials}
                        </div>
                      )}
                      <div className="min-w-0 text-left">
                        <h4 className="text-sm md:text-base font-bold text-gray-900 truncate flex items-center gap-2">
                          {prof.name}
                        </h4>
                        <p className="text-xs md:text-sm text-[#a89070] font-semibold flex items-center gap-1.5 mt-0.5">
                          <Briefcase className="w-3.5 h-3.5 shrink-0" />
                          <span>{prof.role}</span>
                        </p>
                        
                        {/* Location and home visit badge */}
                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                          <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            prof.service_modes === 'home_only'
                              ? 'bg-amber-100 text-amber-800 border border-amber-200'
                              : prof.service_modes === 'clinic_only'
                              ? 'bg-blue-100 text-blue-800 border border-blue-200'
                              : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          }`}>
                            {prof.service_modes === 'home_only' ? (
                              <><Home className="w-3 h-3" /> Apenas a Domicílio</>
                            ) : prof.service_modes === 'clinic_only' ? (
                              <><Building2 className="w-3 h-3" /> Apenas no Salão/Clínica</>
                            ) : (
                              <><Home className="w-3 h-3" /> No Salão & a Domicílio</>
                            )}
                          </span>

                          {isHomeService && (prof.default_travel_fee || 0) > 0 && (
                            <span className="text-[10px] text-gray-600 bg-gray-100 px-2 py-0.5 rounded-md font-semibold flex items-center gap-1">
                              <Car className="w-3 h-3 text-amber-600" />
                              Taxa: {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(prof.default_travel_fee || 0)}
                            </span>
                          )}

                          {isHomeService && prof.home_service_radius && (
                            <span className="text-[10px] text-gray-500 bg-gray-50 px-2 py-0.5 rounded-md font-medium flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-gray-400" />
                              {prof.home_service_radius}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                     <div className="flex flex-wrap items-center justify-between sm:justify-end gap-6 sm:w-2/3">
                      <div className="text-left sm:text-right">
                        <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-extrabold px-2.5 py-1 rounded-full">
                          {prof.commission_percentage || 0}%
                        </span>
                        <p className="text-[10px] text-gray-400 font-medium mt-1">Comissão</p>
                      </div>

                      <div className="text-left sm:text-right">
                        <span className="inline-flex items-center gap-1 bg-purple-50 text-purple-800 border border-purple-200 text-xs font-extrabold px-2.5 py-1 rounded-full">
                          {prof.max_concurrent_clients || 1}
                        </span>
                        <p className="text-[10px] text-gray-400 font-medium mt-1">Capacidade</p>
                      </div>

                      <div className="text-left sm:text-right min-w-[120px]">
                        <span className="inline-flex items-center gap-1 text-sm font-black text-gray-900 bg-gray-50 border border-gray-100 px-2.5 py-1 rounded-full">
                          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(prof.accumulated_commission || 0)}
                        </span>
                        <p className="text-[10px] text-gray-400 font-medium mt-1">Acumulado</p>
                        
                        {(prof.accumulated_commission || 0) > 0 && (
                          <button
                            onClick={() => handlePayCommission(prof)}
                            className="mt-1.5 text-[9px] font-black uppercase tracking-wider bg-emerald-600 hover:bg-emerald-700 text-white px-2 py-1 rounded-lg transition-colors shadow-xs cursor-pointer flex items-center justify-center space-x-1 w-full"
                          >
                            <span>Pagar Comissão</span>
                          </button>
                        )}
                      </div>

                      <div className="text-left sm:text-right">
                        <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold px-2.5 py-1 rounded-full">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
                          <span>{prof.rating ? Number(prof.rating).toFixed(1) : '5.0'}</span>
                        </span>
                        <p className="text-[10px] text-gray-400 font-medium mt-1">Classificação</p>
                      </div>

                      <div className="flex items-center space-x-1 bg-gray-50 border border-gray-100 p-1.5 rounded-xl">
                        <button onClick={() => handleProfEdit(prof)} className="p-1.5 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors" title="Editar">
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleProfDelete(prof.id)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Excluir">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
              {professionals.length === 0 && (
                <li className="p-8 text-center text-gray-500">Nenhum profissional cadastrado para esta loja ainda.</li>
              )}
            </ul>
          </div>
        </>
      )}

      {/* Reviews moderation sub-tab panel view */}
      {activeSubTab === 'reviews' && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl shadow-xs border border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-gray-900">Moderação de Depoimentos</h3>
              <p className="text-xs text-gray-500 mt-0.5">Veja todas as avaliações que seus clientes deixaram no portal e remova depoimentos indesejados ou falsos com um clique.</p>
            </div>
            <div className="shrink-0 flex items-center gap-2 bg-amber-50 text-amber-800 border border-amber-200/50 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider self-start md:self-auto">
              <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
              <span>
                Média: {reviews.length > 0 ? (reviews.reduce((acc, curr) => acc + curr.rating, 0) / reviews.length).toFixed(1) : '0.0'} ({reviews.length} total)
              </span>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <ul className="divide-y divide-gray-100">
              {reviews.map(rev => {
                const initials = rev.patient_name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
                return (
                  <li key={rev.id} className="flex flex-col sm:flex-row sm:items-start justify-between p-5 hover:bg-gray-50/40 transition-colors gap-4">
                    <div className="flex items-start space-x-3 md:space-x-4 min-w-0">
                      <div className="shrink-0 w-10 h-10 rounded-full bg-gray-100 text-gray-600 font-bold flex items-center justify-center text-xs border border-gray-200">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-bold text-gray-900 truncate">{rev.patient_name}</h4>
                          <span className="inline-flex items-center gap-0.5 bg-amber-50 text-amber-700 text-[10px] font-black px-2 py-0.5 rounded-full">
                            {rev.rating} ★
                          </span>
                        </div>
                        <p className="text-xs text-gray-400 mt-0.5">{rev.created_at ? new Date(rev.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Data indisponível'}</p>
                        <p className="text-sm text-gray-600 italic mt-2 border-l-2 border-gray-200 pl-3 py-0.5">"{rev.comment || 'Sem comentário por escrito.'}"</p>
                      </div>
                    </div>
                    <div className="shrink-0 self-end sm:self-center">
                      <button 
                        onClick={() => handleDeleteReview(rev.id)} 
                        className="flex items-center space-x-1 px-3 py-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                        title="Remover avaliação permanentemente"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Apagar</span>
                      </button>
                    </div>
                  </li>
                );
              })}
              {reviews.length === 0 && (
                <li className="p-12 text-center text-gray-500">
                  <div className="max-w-xs mx-auto">
                    <MessageSquare className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                    <p className="text-sm font-semibold text-gray-700">Nenhuma avaliação ainda</p>
                    <p className="text-xs text-gray-400 mt-1">Quando seus clientes deixarem depoimentos no portal do cliente, eles aparecerão aqui para sua moderação.</p>
                  </div>
                </li>
              )}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
