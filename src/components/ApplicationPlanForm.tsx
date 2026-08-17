import { useState, useEffect } from 'react';
import { Save, Check, FileText } from 'lucide-react';
import { getActiveStoreSlug } from '../utils/multiStore';

interface ApplicationPlanFormProps {
  patientId: string;
}

export default function ApplicationPlanForm({ patientId }: ApplicationPlanFormProps) {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState<any>({});
  const [history, setHistory] = useState<any[]>([]);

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
        if (data.length > 0 && Object.keys(formData).length === 0) {
          try {
            setFormData(JSON.parse(data[0].content));
          } catch (e) {}
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleChange = (field: string, value: any) => {
    setFormData((prev: any) => ({ ...prev, [field]: value }));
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

      const res = await fetch(`/api/patients/${patientId}/application-plans`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ content: JSON.stringify(formData) })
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
