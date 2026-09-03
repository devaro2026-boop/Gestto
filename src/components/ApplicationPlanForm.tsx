import { useState, useEffect } from 'react';
import { Save, Check, FileText, Trash2, MapPin, Plus, Info, Sparkles, Activity } from 'lucide-react';
import { getActiveStoreSlug } from '../utils/multiStore';

interface FacePin {
  id: string;
  x: number; // percentage
  y: number; // percentage
  region: string;
  product: 'botox' | 'filler' | 'other';
  dosage: string;
  notes: string;
}

interface ApplicationPlanFormProps {
  patientId: string;
}

export default function ApplicationPlanForm({ patientId }: ApplicationPlanFormProps) {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState<any>({ pins: [] });
  const [history, setHistory] = useState<any[]>([]);
  
  // Interactive Pin States
  const [pins, setPins] = useState<FacePin[]>([]);
  const [selectedPin, setSelectedPin] = useState<FacePin | null>(null);
  const [showPinModal, setShowPinModal] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [tempCoords, setTempCoords] = useState<{ x: number; y: number } | null>(null);
  
  // Pin form states
  const [pinRegion, setPinRegion] = useState('');
  const [pinProduct, setPinProduct] = useState<'botox' | 'filler' | 'other'>('botox');
  const [pinDosage, setPinDosage] = useState('');
  const [pinNotes, setPinNotes] = useState('');

  useEffect(() => {
    fetchHistory();
  }, [patientId]);

  const fetchHistory = async () => {
    try {
      const slug = getActiveStoreSlug();
      const headers = slug && slug !== 'principal' ? { 'X-Store-Slug': slug } : {};
      
      const res = await fetch(`/api/patients/${patientId}/application-plans`, { headers });
      if (res.ok) {
        const data = await res.json();
        setHistory(data);
        if (data.length > 0) {
          try {
            const parsed = JSON.parse(data[0].content);
            setFormData(parsed);
            if (parsed.pins) {
              setPins(parsed.pins);
            } else {
              setPins([]);
            }
          } catch (e) {
            setPins([]);
          }
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleChange = (field: string, value: any) => {
    setFormData((prev: any) => ({ ...prev, [field]: value }));
  };

  const handleSavePinsToFormData = (updatedPins: FacePin[]) => {
    setPins(updatedPins);
    setFormData((prev: any) => ({ ...prev, pins: updatedPins }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const slug = getActiveStoreSlug();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (slug && slug !== 'principal') {
        headers['X-Store-Slug'] = slug;
      }

      // Ensure fresh pins are embedded in formData
      const submissionData = { ...formData, pins };

      const res = await fetch(`/api/patients/${patientId}/application-plans`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ content: JSON.stringify(submissionData) })
      });

      if (res.ok) {
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
        fetchHistory();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFaceClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = parseFloat((((e.clientX - rect.left) / rect.width) * 100).toFixed(2));
    const y = parseFloat((((e.clientY - rect.top) / rect.height) * 100).toFixed(2));
    
    // Suggest region name based on coordinate sectors
    let suggestedRegion = '';
    if (x < 50) {
      // Left Face: Esthetic Face
      if (y < 25) suggestedRegion = 'Testa (M. Frontal)';
      else if (y < 35) suggestedRegion = 'Glabela (Sobrancelha)';
      else if (y < 45) suggestedRegion = 'Região Periocular (Olhos)';
      else if (y < 55) suggestedRegion = 'Malar (Bochecha)';
      else if (y < 65) suggestedRegion = 'Sulco Nasogeniano / Nariz';
      else if (y < 75) suggestedRegion = 'Lábios';
      else if (y < 85) suggestedRegion = 'Mento (Queixo)';
      else suggestedRegion = 'Pescoço';
    } else {
      // Right Face: Muscle diagram
      if (y < 25) suggestedRegion = 'M. Frontal';
      else if (y < 35) suggestedRegion = 'M. Corrugador / Procero';
      else if (y < 45) suggestedRegion = 'M. Orbicular do Olho';
      else if (y < 55) suggestedRegion = 'M. Zigomático / Nasal';
      else if (y < 65) suggestedRegion = 'M. Masseter';
      else if (y < 75) suggestedRegion = 'M. Orbicular da Boca';
      else if (y < 85) suggestedRegion = 'M. Mentual / Mandíbula';
      else suggestedRegion = 'M. Platisma';
    }

    setTempCoords({ x, y });
    setPinRegion(suggestedRegion);
    setPinProduct('botox');
    setPinDosage('');
    setPinNotes('');
    setModalMode('create');
    setSelectedPin(null);
    setShowPinModal(true);
  };

  const handleAddPin = () => {
    if (!pinRegion.trim()) {
      alert('Por favor, informe a região ou músculo.');
      return;
    }
    if (!tempCoords) return;

    const newPin: FacePin = {
      id: Math.random().toString(36).substr(2, 9),
      x: tempCoords.x,
      y: tempCoords.y,
      region: pinRegion.trim(),
      product: pinProduct,
      dosage: pinDosage.trim(),
      notes: pinNotes.trim()
    };

    const updatedPins = [...pins, newPin];
    handleSavePinsToFormData(updatedPins);
    setShowPinModal(false);
    setTempCoords(null);
  };

  const handleEditPinClick = (pin: FacePin, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedPin(pin);
    setPinRegion(pin.region);
    setPinProduct(pin.product);
    setPinDosage(pin.dosage);
    setPinNotes(pin.notes);
    setModalMode('edit');
    setShowPinModal(true);
  };

  const handleUpdatePin = () => {
    if (!selectedPin) return;
    if (!pinRegion.trim()) {
      alert('Por favor, informe a região ou músculo.');
      return;
    }

    const updatedPins = pins.map(p => {
      if (p.id === selectedPin.id) {
        return {
          ...p,
          region: pinRegion.trim(),
          product: pinProduct,
          dosage: pinDosage.trim(),
          notes: pinNotes.trim()
        };
      }
      return p;
    });

    handleSavePinsToFormData(updatedPins);
    setShowPinModal(false);
    setSelectedPin(null);
  };

  const handleDeletePin = (pinId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const updatedPins = pins.filter(p => p.id !== pinId);
    handleSavePinsToFormData(updatedPins);
    if (selectedPin?.id === pinId) {
      setSelectedPin(null);
      setShowPinModal(false);
    }
  };

  const fillerRegions = [
    'Lábios', 'Sulco Nasogeniano', 'Malar', 'Olheira', 'Mento',
    'Ângulo da Mandíbula', 'Contorno da Mandíbula', 'Pré-Jowls',
    'Linha Marionete', 'Têmpora', 'Nariz'
  ];

  const botoxRegions = [
    'M. Frontal', 'M. Procero', 'M. Corrugador Supercílio',
    'M. Orbicular do Olho', 'M. Nasal', 'M. Masseter', 'M. Temp',
    'M. Levantador', 'M. Orbicular da Boca', 'M. Depressor do Lábio Inferior',
    'M. Mentual', 'M. Plastisma'
  ];

  const calculateTotalBotox = () => {
    return botoxRegions.reduce((sum, region) => {
      const val = parseInt(formData[`botox_${region}`] || '0', 10);
      return sum + (isNaN(val) ? 0 : val);
    }, 0);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-xl font-bold text-gray-800">Plano de Aplicação</h3>
        {history.length > 0 && (
          <span className="text-sm text-gray-500 flex items-center gap-1 bg-gray-100 px-3 py-1.5 rounded-full">
            <FileText className="w-4 h-4" />
            Última atualização: {new Date(history[0].created_at).toLocaleDateString()}
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Preenchimento e Toxina */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Preenchimento Ácido Hialurônico */}
          <div className="bg-pink-50/50 p-6 rounded-2xl border border-pink-100 shadow-sm">
            <h4 className="font-bold text-pink-600 mb-4 text-center text-lg">Preenchimento Ácido Hialurônico</h4>
            <div className="space-y-3">
              <div className="flex text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 border-b border-pink-200 pb-2">
                <div className="flex-1">Região Tratada</div>
                <div className="w-32 text-center">Volume Injetado</div>
              </div>
              {fillerRegions.map(region => (
                <div key={region} className="flex items-center gap-4">
                  <div className="flex-1 text-sm font-medium text-gray-700">{region}</div>
                  <input
                    type="text"
                    className="w-32 p-2 border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-500 outline-none text-sm text-center bg-white"
                    placeholder="Ex: 1ml"
                    value={formData[`filler_${region}`] || ''}
                    onChange={(e) => handleChange(`filler_${region}`, e.target.value)}
                  />
                </div>
              ))}
            </div>
            
            {/* Etiquetas */}
            <div className="mt-6 pt-6 border-t border-pink-200">
               <h5 className="font-bold text-gray-600 text-sm mb-3 text-center">Etiquetas Preenchedor (Lotes)</h5>
               <div className="space-y-2">
                 {[1,2,3,4,5].map(num => (
                   <input
                    key={num}
                    type="text"
                    className="w-full p-2.5 border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-500 outline-none text-sm bg-white text-center text-gray-600"
                    placeholder="Cole a etiqueta ou digite o lote"
                    value={formData[`etiqueta_${num}`] || ''}
                    onChange={(e) => handleChange(`etiqueta_${num}`, e.target.value)}
                   />
                 ))}
               </div>
            </div>
          </div>

          {/* Toxina Botulínica */}
          <div className="bg-purple-50/50 p-6 rounded-2xl border border-purple-100 shadow-sm">
            <h4 className="font-bold text-purple-600 mb-4 text-center text-lg">Toxina Botulínica</h4>
            <div className="space-y-3">
              <div className="flex text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 border-b border-purple-200 pb-2">
                <div className="flex-1">Região Tratada</div>
                <div className="w-32 text-center">Unidades</div>
              </div>
              {botoxRegions.map(region => (
                <div key={region} className="flex items-center gap-4">
                  <div className="flex-1 text-sm font-medium text-gray-700">{region}</div>
                  <input
                    type="number"
                    min="0"
                    className="w-32 p-2 border border-purple-200 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none text-sm text-center bg-white"
                    placeholder="0"
                    value={formData[`botox_${region}`] || ''}
                    onChange={(e) => handleChange(`botox_${region}`, e.target.value)}
                  />
                </div>
              ))}
              
              <div className="flex items-center gap-4 mt-6 pt-4 border-t border-purple-200">
                  <div className="flex-1 text-base font-black text-gray-900">Total de Unidades</div>
                  <div className="w-32 p-2 bg-purple-100 text-purple-800 rounded-lg text-center font-bold">
                    {calculateTotalBotox()} U
                  </div>
              </div>
            </div>
          </div>
          
        </div>

        {/* Mapeamento de Aplicação Facial Interativo */}
        <div className="bg-white p-6 rounded-3xl border border-gray-150 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 text-[10px] font-black tracking-wider uppercase bg-pink-100 text-pink-700 rounded-md animate-pulse">Exclusivo</span>
                <h4 className="font-extrabold text-gray-900 text-base flex items-center gap-2">
                  <Activity className="w-5 h-5 text-pink-600" />
                  Mapeamento de Aplicação Facial Interativo
                </h4>
              </div>
              <p className="text-xs text-gray-500 font-medium mt-1">
                Selecione as regiões diretamente clicando nos rostos abaixo (Estética à esquerda, Anatomia Muscular à direita).
              </p>
            </div>
            {pins.length > 0 && (
              <button
                type="button"
                onClick={() => { if (confirm('Limpar todas as marcações do mapa?')) handleSavePinsToFormData([]); }}
                className="text-xs font-black text-red-600 hover:text-red-700 uppercase tracking-wider flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-red-50 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Limpar Mapa
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left side: The Dual Face Canvas */}
            <div className="lg:col-span-7 flex flex-col items-center">
              <div 
                onClick={handleFaceClick}
                className="relative w-full max-w-[580px] bg-gradient-to-b from-[#fdfbf7] to-[#f5f1ea] border border-[#ebdcd0]/70 rounded-3xl shadow-sm p-4 cursor-crosshair overflow-hidden select-none"
                style={{ aspectRatio: '1.9 / 1' }}
              >
                {/* Responsive Dual Face Grid */}
                <div className="w-full h-full flex justify-between items-center relative z-0">
                  {/* FACE 1: Skin / Esthetic (Left half) */}
                  <div className="w-1/2 h-full flex items-center justify-center border-r border-[#ebdcd0]/40 pr-2">
                    <svg viewBox="0 0 100 100" className="w-auto h-[90%] max-h-full text-gray-800" fill="none" xmlns="http://www.w3.org/2000/svg">
                      {/* Stylized Hair back */}
                      <path d="M12,42 C10,25 22,8 50,8 C78,8 90,25 88,42 C87,50 84,55 84,55 C80,32 72,18 50,18 C28,18 20,32 16,55 C16,55 13,50 12,42 Z" fill="#2d2d2d" opacity="0.9" />
                      {/* Ears */}
                      <path d="M16,42 C12,42 12,54 16,54 Z" fill="#eac3a5" stroke="#d5ab8d" strokeWidth="1" />
                      <path d="M84,42 C88,42 88,54 84,54 Z" fill="#eac3a5" stroke="#d5ab8d" strokeWidth="1" />
                      {/* Neck */}
                      <path d="M35,68 C35,85 24,92 24,98 L76,98 C76,92 65,85 65,68 Z" fill="#f5d3b8" />
                      <path d="M35,68 C35,82 50,88 65,68" stroke="#d5ab8d" strokeWidth="1" />
                      {/* Face Skin Contour */}
                      <path d="M16,42 C16,20 28,12 50,12 C72,12 84,20 84,42 C84,68 68,80 50,80 C32,80 16,68 16,42 Z" fill="#fce4d2" stroke="#ebd1bc" strokeWidth="1" />
                      {/* Symmetrical Eyebrows */}
                      <path d="M24,34 C28,30 38,30 42,33" stroke="#2d2d2d" strokeWidth="2.5" strokeLinecap="round" />
                      <path d="M76,34 C72,30 62,30 58,33" stroke="#2d2d2d" strokeWidth="2.5" strokeLinecap="round" />
                      {/* Eyes */}
                      <ellipse cx="34" cy="39" rx="5" ry="3" fill="#ffffff" stroke="#2d2d2d" strokeWidth="1" />
                      <circle cx="34" cy="39" r="2.5" fill="#4a3319" />
                      <circle cx="33.5" cy="38" r="0.8" fill="#ffffff" />
                      
                      <ellipse cx="66" cy="39" rx="5" ry="3" fill="#ffffff" stroke="#2d2d2d" strokeWidth="1" />
                      <circle cx="66" cy="39" r="2.5" fill="#4a3319" />
                      <circle cx="65.5" cy="38" r="0.8" fill="#ffffff" />
                      {/* Eyelashes/Lines */}
                      <path d="M29,38 C32,36 36,36 39,38" stroke="#2d2d2d" strokeWidth="1.2" />
                      <path d="M61,38 C64,36 68,36 71,38" stroke="#2d2d2d" strokeWidth="1.2" />
                      {/* Nose */}
                      <path d="M47,38 L47,56 C47,59 44,61 50,61 C56,61 53,59 53,56" stroke="#ebd1bc" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                      <path d="M48,59 C49,60.5 51,60.5 52,59" stroke="#ebd1bc" strokeWidth="1.5" />
                      {/* Smile / Lips */}
                      <path d="M36,68 C42,72 58,72 64,68" stroke="#e07a7a" strokeWidth="2.5" strokeLinecap="round" fill="none" />
                      <path d="M38,68 C44,66 56,66 62,68" stroke="#e07a7a" strokeWidth="1" fill="none" />
                      {/* Chin Shadow */}
                      <path d="M45,76 C47,77.5 53,77.5 55,76" stroke="#ebd1bc" strokeWidth="1" />
                      {/* Hair Front details */}
                      <path d="M16,42 C18,30 24,20 36,15 C42,16 48,15 50,18 C52,15 58,16 64,15 C76,20 82,30 84,42" fill="none" stroke="#2d2d2d" strokeWidth="1.5" />
                      {/* Label */}
                      <text x="50" y="93" textAnchor="middle" fill="#8f7b62" fontSize="6.5" fontWeight="900" letterSpacing="0.5">ESTÉTICA CLÍNICA</text>
                    </svg>
                  </div>

                  {/* FACE 2: Anatomical Muscle (Right half) */}
                  <div className="w-1/2 h-full flex items-center justify-center pl-2">
                    <svg viewBox="0 0 100 100" className="w-auto h-[90%] max-h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
                      {/* Head base contour */}
                      <path d="M16,42 C16,20 28,12 50,12 C72,12 84,20 84,42 C84,68 68,80 50,80 C32,80 16,68 16,42 Z" fill="#ebdcd0" stroke="#dfd3c3" strokeWidth="1" />
                      {/* Neck Muscles */}
                      <path d="M35,68 L24,98 L76,98 L65,68 Z" fill="#cb9b8c" />
                      <path d="M42,68 L32,98 M58,68 L68,98 M50,68 L50,98" stroke="#a05d46" strokeWidth="1" strokeDasharray="2,2" />
                      {/* M. Frontal (Forehead muscle fibers) */}
                      <path d="M22,17 C28,15 40,15 50,15 C60,15 72,15 78,17 L78,32 C70,30 60,31 50,31 C40,31 30,30 22,32 Z" fill="#d05a49" opacity="0.85" stroke="#9d3223" strokeWidth="0.5" />
                      {/* Frontal fibers lines */}
                      <path d="M28,17 L28,31 M36,16 L36,31 M44,15 L44,31 M52,15 L52,31 M60,15 L60,31 M68,16 L68,31 M74,17 L74,31" stroke="#ffc5bd" strokeWidth="0.8" opacity="0.7" />
                      {/* Corrugator supercilii / Procerus */}
                      <path d="M44,30 L56,30 L50,38 Z" fill="#a83526" stroke="#7b1f13" strokeWidth="0.5" />
                      <path d="M47,30 L47,36 M50,30 L50,38 M53,30 L53,36" stroke="#ffc5bd" strokeWidth="0.5" />
                      {/* Orbicularis oculi (Eye ring muscles) */}
                      <ellipse cx="34" cy="39" rx="10" ry="7" fill="#d05a49" stroke="#9d3223" strokeWidth="0.5" opacity="0.9" />
                      <ellipse cx="34" cy="39" rx="6" ry="3.5" fill="#ffffff" />
                      <circle cx="34" cy="39" r="1.5" fill="#2d2d2d" />
                      <ellipse cx="66" cy="39" rx="10" ry="7" fill="#d05a49" stroke="#9d3223" strokeWidth="0.5" opacity="0.9" />
                      <ellipse cx="66" cy="39" rx="6" ry="3.5" fill="#ffffff" />
                      <circle cx="66" cy="39" r="1.5" fill="#2d2d2d" />
                      {/* Nasal Muscle */}
                      <path d="M43,45 L57,45 L50,56 Z" fill="#b84737" stroke="#9d3223" strokeWidth="0.5" />
                      {/* Orbicularis oris (Mouth ring muscle) */}
                      <ellipse cx="50" cy="68" rx="16" ry="8" fill="#d05a49" stroke="#9d3223" strokeWidth="0.5" opacity="0.9" />
                      <ellipse cx="50" cy="68" rx="12" ry="4" fill="#cb9b8c" />
                      {/* Mouth lines */}
                      <path d="M38,68 L62,68" stroke="#7b1f13" strokeWidth="1.5" />
                      {/* Masseter muscles (Cheeks) */}
                      <path d="M18,48 C20,55 24,65 30,70 L24,72 C19,65 17,55 18,48 Z" fill="#b84737" opacity="0.9" />
                      <path d="M82,48 C80,55 76,65 70,70 L76,72 C81,65 83,55 82,48 Z" fill="#b84737" opacity="0.9" />
                      {/* Muscle fiber lines for masseter */}
                      <path d="M20,49 L28,68 M80,49 L72,68" stroke="#ffc5bd" strokeWidth="0.6" opacity="0.6" />
                      {/* Label */}
                      <text x="50" y="93" textAnchor="middle" fill="#8f7b62" fontSize="6.5" fontWeight="900" letterSpacing="0.5">ANATOMIA MUSCULAR</text>
                    </svg>
                  </div>
                </div>

                {/* Plot Placed Pins */}
                {pins.map((pin, idx) => {
                  const isSelected = selectedPin?.id === pin.id;
                  const colorClass = 
                    pin.product === 'botox' 
                      ? 'bg-purple-600 border-purple-200 text-white shadow-purple-200' 
                      : pin.product === 'filler'
                        ? 'bg-pink-600 border-pink-200 text-white shadow-pink-200'
                        : 'bg-amber-600 border-amber-200 text-white shadow-amber-200';
                  
                  return (
                    <div
                      key={pin.id}
                      onClick={(e) => handleEditPinClick(pin, e)}
                      style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full border-2 flex items-center justify-center font-black text-[10px] cursor-pointer transition-all hover:scale-125 hover:z-30 select-none shadow-md ${colorClass} ${
                        isSelected ? 'ring-4 ring-pink-500/30 scale-110 z-20' : 'z-10'
                      }`}
                      title={`${pin.region} (${pin.dosage})`}
                    >
                      {idx + 1}
                    </div>
                  );
                })}
              </div>
              <div className="flex gap-4 mt-3.5 text-[10px] font-black uppercase tracking-wider text-gray-500">
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-purple-600"></span> Toxina</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-pink-600"></span> Preenchimento</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-amber-600"></span> Outro</span>
              </div>
            </div>

            {/* Right side: Interactive Legend List */}
            <div className="lg:col-span-5 space-y-4">
              <h5 className="font-extrabold text-xs uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-pink-600" />
                Histórico de Marcações deste Plano ({pins.length})
              </h5>
              
              {pins.length === 0 ? (
                <div className="text-center p-6 bg-gray-50/50 rounded-2xl border border-dashed border-gray-100 flex flex-col items-center justify-center gap-2">
                  <MapPin className="w-8 h-8 text-gray-300" />
                  <p className="text-xs font-semibold text-gray-400">Nenhum ponto marcado no rosto ainda.</p>
                  <p className="text-[10px] text-gray-400">Clique em qualquer local dos rostos ao lado para inserir uma nova marcação.</p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
                  {pins.map((pin, idx) => (
                    <div 
                      key={pin.id}
                      onClick={() => handleEditPinClick(pin)}
                      className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 text-left ${
                        selectedPin?.id === pin.id 
                          ? 'bg-pink-50/50 border-pink-200' 
                          : 'bg-white border-gray-150 hover:bg-gray-50/50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className={`w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-[10px] font-black ${
                          pin.product === 'botox' 
                            ? 'bg-purple-100 text-purple-700' 
                            : pin.product === 'filler'
                              ? 'bg-pink-100 text-pink-700'
                              : 'bg-amber-100 text-amber-700'
                        }`}>
                          {idx + 1}
                        </span>
                        <div className="truncate">
                          <h6 className="text-xs font-bold text-gray-800 truncate">{pin.region}</h6>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded ${
                              pin.product === 'botox' 
                                ? 'bg-purple-50 text-purple-700' 
                                : pin.product === 'filler'
                                  ? 'bg-pink-50 text-pink-700'
                                  : 'bg-amber-50 text-amber-700'
                            }`}>
                              {pin.product === 'botox' ? 'Toxina' : pin.product === 'filler' ? 'Preenchedor' : 'Outro'}
                            </span>
                            {pin.dosage && (
                              <span className="text-[10px] font-extrabold text-gray-500">
                                {pin.dosage}
                              </span>
                            )}
                          </div>
                          {pin.notes && (
                            <p className="text-[10px] text-gray-400 mt-1 italic truncate max-w-[200px]">"{pin.notes}"</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); handleDeletePin(pin.id); }}
                          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Modal para Adicionar / Editar Marcação Facial */}
        {showPinModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-xs">
            <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-xl border border-gray-100 relative animate-in fade-in zoom-in duration-150">
              <h4 className="font-extrabold text-gray-900 text-sm uppercase tracking-wider mb-4 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-pink-600" />
                {modalMode === 'create' ? 'Adicionar Marcação' : 'Editar Marcação'}
              </h4>

              <div className="space-y-4">
                {/* Produto */}
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1.5">Tipo de Procedimento</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'botox', label: 'Toxina' },
                      { id: 'filler', label: 'Preenchedor' },
                      { id: 'other', label: 'Outro' }
                    ].map(prod => (
                      <button
                        key={prod.id}
                        type="button"
                        onClick={() => setPinProduct(prod.id as any)}
                        className={`py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all border ${
                          pinProduct === prod.id
                            ? prod.id === 'botox'
                              ? 'bg-purple-600 border-purple-700 text-white shadow-sm'
                              : prod.id === 'filler'
                                ? 'bg-pink-600 border-pink-700 text-white shadow-sm'
                                : 'bg-amber-600 border-amber-700 text-white shadow-sm'
                            : 'bg-gray-50 border-gray-200 hover:bg-gray-100 text-gray-600'
                        }`}
                      >
                        {prod.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Região */}
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Região / Músculo</label>
                  <input
                    type="text"
                    className="w-full p-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-pink-500 outline-none text-xs bg-gray-50 font-medium"
                    placeholder="Ex: Testa, M. Frontal, Glabela..."
                    value={pinRegion}
                    onChange={(e) => setPinRegion(e.target.value)}
                  />
                </div>

                {/* Quantidade / Unidade */}
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Quantidade / Dosagem</label>
                  <input
                    type="text"
                    className="w-full p-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-pink-500 outline-none text-xs bg-gray-50 font-medium"
                    placeholder={pinProduct === 'botox' ? 'Ex: 4 U' : 'Ex: 1 ml, 0.5 seringa'}
                    value={pinDosage}
                    onChange={(e) => setPinDosage(e.target.value)}
                  />
                </div>

                {/* Observações específicas do ponto */}
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Observações do Ponto (Opcional)</label>
                  <input
                    type="text"
                    className="w-full p-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-pink-500 outline-none text-xs bg-gray-50 font-medium"
                    placeholder="Ex: Agulha 30G, Plano Profundo..."
                    value={pinNotes}
                    onChange={(e) => setPinNotes(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex gap-2.5 mt-6 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => { setShowPinModal(false); setTempCoords(null); }}
                  className="flex-1 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors"
                >
                  Cancelar
                </button>
                {modalMode === 'edit' && (
                  <button
                    type="button"
                    onClick={() => handleDeletePin(selectedPin!.id)}
                    className="px-3 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
                    title="Excluir marcação"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={modalMode === 'create' ? handleAddPin : handleUpdatePin}
                  className="flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider bg-pink-600 hover:bg-pink-700 text-white transition-colors"
                >
                  {modalMode === 'create' ? 'Salvar' : 'Atualizar'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Notas Adicionais */}
        <div className="mt-8">
          <label className="block text-sm font-bold text-gray-700 mb-2">Observações / Plano de Aplicação (Desenho)</label>
          <textarea
            rows={5}
            className="w-full p-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none resize-none text-sm bg-gray-50"
            placeholder="Anote detalhes específicos, diluição, marca da toxina, ou outras observações clínicas importantes..."
            value={formData.notas || ''}
            onChange={(e) => handleChange('notas', e.target.value)}
          ></textarea>
        </div>

        <div className="flex justify-end pt-4 border-t border-gray-100">
          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto px-8 py-3 bg-pink-600 hover:bg-pink-700 text-white rounded-xl font-medium transition-colors flex items-center justify-center space-x-2 shadow-sm shadow-pink-200"
          >
            {loading ? (
              <span className="inline-block animate-spin rounded-full h-5 w-5 border-b-2 border-white"></span>
            ) : success ? (
              <>
                <Check className="w-5 h-5" />
                <span>Salvo com sucesso!</span>
              </>
            ) : (
              <>
                <Save className="w-5 h-5" />
                <span>Salvar Plano de Aplicação</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
