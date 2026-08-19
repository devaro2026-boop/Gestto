import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import SignatureCanvas from 'react-signature-canvas';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { Patient, Photo, ConsentForm, Package } from '../types';
import { User, Image as ImageIcon, FileText, PenTool, CreditCard, ChevronLeft, Camera, Upload, Trash2, Edit3 } from 'lucide-react';
import { Link } from 'react-router-dom';
import AnamnesisForm from '../components/AnamnesisForm';
import ApplicationPlanForm from '../components/ApplicationPlanForm';
import BudgetsTab from '../components/BudgetsTab';
import { getActiveStoreSlug, getActiveStoreType } from '../utils/multiStore';

export default function PatientDetails() {
  const { id } = useParams();
  const slug = getActiveStoreSlug();
  const prefix = slug && slug !== 'principal' ? `/loja/${slug}` : '';
  const storeType = getActiveStoreType();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [activeTab, setActiveTab] = useState(storeType === 'salao' ? 'orcamentos' : 'prontuario');
  
  // Tab States
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [forms, setForms] = useState<ConsentForm[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  
  // Refs for signature and PDF
  const sigCanvas = useRef<SignatureCanvas>(null);
  const pdfRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchPatientData();
  }, [id]);

  const fetchPatientData = async () => {
    try {
      const pRes = await fetch(`/api/patients/${id}`);
      setPatient(await pRes.json());
      
      const photoRes = await fetch(`/api/patients/${id}/photos`);
      setPhotos(await photoRes.json());

      const formRes = await fetch(`/api/patients/${id}/consent-forms`);
      setForms(await formRes.json());

      const pkgRes = await fetch(`/api/patients/${id}/packages`);
      setPackages(await pkgRes.json());
    } catch (e) { console.error(e); }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'before' | 'after') => {
    if (!e.target.files?.[0]) return;
    const formData = new FormData();
    formData.append('photo', e.target.files[0]);
    formData.append('patient_id', id!);
    formData.append('type', type);
    formData.append('date', new Date().toISOString());

    await fetch('/api/photos/upload', {
      method: 'POST',
      body: formData,
    });
    fetchPatientData();
  };

  const handleDeletePhoto = async (photoId: number) => {
    if (!confirm('Tem certeza que deseja excluir esta foto?')) return;
    await fetch(`/api/photos/${photoId}`, { method: 'DELETE' });
    fetchPatientData();
  };

  const handleReplacePhoto = async (e: React.ChangeEvent<HTMLInputElement>, type: 'before' | 'after', oldPhotoId: number) => {
    if (!e.target.files?.[0]) return;
    // First upload the new one
    await handlePhotoUpload(e, type);
    // Then delete the old one
    await fetch(`/api/photos/${oldPhotoId}`, { method: 'DELETE' });
    fetchPatientData();
  };


  const saveConsentForm = async () => {
    if (!sigCanvas.current || sigCanvas.current.isEmpty()) {
      alert("Por favor, assine o termo.");
      return;
    }
    const signatureBase64 = sigCanvas.current.toDataURL();
    
    // Generate PDF
    if (pdfRef.current) {
        const canvas = await html2canvas(pdfRef.current, { scale: 2 });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        
        // Em um app real, faríamos upload do PDF, mas aqui vamos salvar os dados
        const pdfBlob = pdf.output('blob');
        const formData = new FormData();
        formData.append('pdf', pdfBlob, 'termo.pdf');
        formData.append('patient_id', id!);
        formData.append('title', 'Termo de Consentimento Padrão');
        formData.append('signature_base64', signatureBase64);

        await fetch('/api/consent-forms/upload-pdf', {
            method: 'POST',
            body: formData
        });
        
        sigCanvas.current.clear();
        fetchPatientData();
        alert("Termo salvo com sucesso e PDF gerado.");
    }
  };

  if (!patient) return <div className="p-4 md:p-8">Carregando...</div>;

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      <Link to={`${prefix}/patients`} className="flex items-center text-gray-500 hover:text-gray-900 mb-4 md:mb-6 w-fit text-sm md:text-base">
        <ChevronLeft className="w-4 h-4 md:w-5 md:h-5 mr-1" />
        Voltar para pacientes
      </Link>
      
      <header className="bg-white p-4 md:p-6 rounded-2xl shadow-sm border border-gray-100 mb-6 md:mb-8 flex flex-col sm:flex-row items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-6">
        <div className="w-16 h-16 md:w-20 md:h-20 bg-gray-100 rounded-full flex items-center justify-center text-gray-500 shrink-0">
          <User className="w-8 h-8 md:w-10 md:h-10" />
        </div>
        <div>
          <h2 className="text-xl md:text-3xl font-bold text-gray-900">{patient.name}</h2>
          <div className="flex flex-wrap items-center gap-y-1 gap-x-2 sm:gap-x-4 mt-1 md:mt-2 text-gray-500 text-xs md:text-sm">
            <span>{patient.phone}</span>
            <span className="hidden sm:inline">•</span>
            <span className="truncate max-w-[200px] sm:max-w-none">{patient.email}</span>
            <span className="hidden sm:inline">•</span>
            <span>CPF: {patient.cpf}</span>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="flex space-x-1 md:space-x-2 border-b border-gray-200 mb-6 md:mb-8 overflow-x-auto scrollbar-hide">
        {[
          { id: 'prontuario', icon: FileText, label: 'Anamnese', show: storeType !== 'salao' },
          { id: 'plano', icon: FileText, label: 'Plano de Aplicação', show: storeType !== 'salao' },
          { id: 'orcamentos', icon: CreditCard, label: 'Orçamentos', show: true },
          { id: 'fotos', icon: ImageIcon, label: 'Galeria (Antes/Depois)', show: storeType !== 'salao' },
          { id: 'assinatura', icon: PenTool, label: 'Termos e Assinatura', show: storeType !== 'salao' },
          { id: 'pacotes', icon: CreditCard, label: 'Pacotes e Sessões', show: true },
        ].filter(tab => tab.show).map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center space-x-2 px-4 md:px-5 py-2.5 md:py-3 border-b-2 font-medium whitespace-nowrap transition-colors text-sm md:text-base ${
              activeTab === tab.id ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <tab.icon className="w-4 h-4 md:w-5 md:h-5" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      <div className="bg-white p-4 md:p-8 rounded-2xl shadow-sm border border-gray-100 min-h-[400px] md:min-h-[500px]">
        {activeTab === 'fotos' && (
          <div>
            <h3 className="text-lg md:text-xl font-bold mb-4 md:mb-6">Comparação Antes e Depois</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-8 mb-6 md:mb-8">
              <div className="border-2 border-dashed border-gray-200 rounded-2xl p-4 md:p-6 text-center flex flex-col items-center">
                <h4 className="font-semibold text-gray-700 mb-4 md:mb-6">Foto Antes</h4>
                <div className="flex flex-col sm:flex-row gap-3 w-full justify-center">
                  <label className="cursor-pointer bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs md:text-sm font-semibold py-2 px-4 rounded-full transition-colors flex items-center justify-center space-x-2">
                    <Camera className="w-4 h-4" />
                    <span>Tirar Foto</span>
                    <input type="file" accept="image/*" capture="environment" onChange={e => handlePhotoUpload(e, 'before')} className="hidden" />
                  </label>
                  <label className="cursor-pointer bg-gray-50 hover:bg-gray-100 text-gray-700 text-xs md:text-sm font-semibold py-2 px-4 rounded-full transition-colors flex items-center justify-center space-x-2">
                    <Upload className="w-4 h-4" />
                    <span>Escolher Arquivo</span>
                    <input type="file" accept="image/*" onChange={e => handlePhotoUpload(e, 'before')} className="hidden" />
                  </label>
                </div>
              </div>
              <div className="border-2 border-dashed border-gray-200 rounded-2xl p-4 md:p-6 text-center flex flex-col items-center">
                <h4 className="font-semibold text-gray-700 mb-4 md:mb-6">Foto Depois</h4>
                <div className="flex flex-col sm:flex-row gap-3 w-full justify-center">
                  <label className="cursor-pointer bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs md:text-sm font-semibold py-2 px-4 rounded-full transition-colors flex items-center justify-center space-x-2">
                    <Camera className="w-4 h-4" />
                    <span>Tirar Foto</span>
                    <input type="file" accept="image/*" capture="environment" onChange={e => handlePhotoUpload(e, 'after')} className="hidden" />
                  </label>
                  <label className="cursor-pointer bg-gray-50 hover:bg-gray-100 text-gray-700 text-xs md:text-sm font-semibold py-2 px-4 rounded-full transition-colors flex items-center justify-center space-x-2">
                    <Upload className="w-4 h-4" />
                    <span>Escolher Arquivo</span>
                    <input type="file" accept="image/*" onChange={e => handlePhotoUpload(e, 'after')} className="hidden" />
                  </label>
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
               <div className="space-y-4">
                  <h4 className="font-semibold text-gray-500 uppercase tracking-wider text-sm">Histórico "Antes"</h4>
                  {photos.filter(p => p.type === 'before').map(p => (
                      <div key={p.id} className="relative group">
                          <img src={p.url} className="w-full rounded-xl object-cover aspect-square shadow-sm" alt="Antes" />
                          <div className="absolute top-2 right-2 flex space-x-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity bg-white/90 p-1.5 rounded-lg shadow-sm">
                            <label className="cursor-pointer p-1 text-gray-600 hover:text-blue-600 rounded">
                              <Edit3 className="w-4 h-4" />
                              <input type="file" accept="image/*" className="hidden" onChange={e => handleReplacePhoto(e, 'before', p.id)} />
                            </label>
                            <button onClick={() => handleDeletePhoto(p.id)} className="p-1 text-gray-600 hover:text-red-600 rounded">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                      </div>
                  ))}
               </div>
               <div className="space-y-4">
                  <h4 className="font-semibold text-gray-500 uppercase tracking-wider text-sm">Histórico "Depois"</h4>
                  {photos.filter(p => p.type === 'after').map(p => (
                      <div key={p.id} className="relative group">
                          <img src={p.url} className="w-full rounded-xl object-cover aspect-square shadow-sm" alt="Depois" />
                          <div className="absolute top-2 right-2 flex space-x-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity bg-white/90 p-1.5 rounded-lg shadow-sm">
                            <label className="cursor-pointer p-1 text-gray-600 hover:text-blue-600 rounded">
                              <Edit3 className="w-4 h-4" />
                              <input type="file" accept="image/*" className="hidden" onChange={e => handleReplacePhoto(e, 'after', p.id)} />
                            </label>
                            <button onClick={() => handleDeletePhoto(p.id)} className="p-1 text-gray-600 hover:text-red-600 rounded">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                      </div>
                  ))}
               </div>
            </div>
          </div>
        )}

        {activeTab === 'assinatura' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
            <div ref={pdfRef} className="p-4 md:p-8 border border-gray-200 rounded-xl bg-gray-50 text-gray-800">
              <h3 className="text-xl md:text-2xl font-bold mb-4 text-center">Termo de Consentimento Livre e Esclarecido</h3>
              <p className="mb-4 text-xs md:text-sm leading-relaxed">
                Eu, <strong>{patient.name}</strong>, portador(a) do CPF <strong>{patient.cpf}</strong>, autorizo a clínica a realizar os procedimentos estéticos propostos.
                Declaro que fui informado(a) sobre os benefícios, riscos, e alternativas aos tratamentos.
              </p>
              <p className="mb-4 text-sm leading-relaxed">
                Autorizo também o registro fotográfico (Antes/Depois) exclusivamente para acompanhamento de evolução clínica.
              </p>
              <div className="mt-12 text-center text-sm">
                 <div className="w-64 border-b border-gray-400 mx-auto mb-2"></div>
                 <p>Assinatura do Paciente</p>
                 <p className="text-xs text-gray-500 mt-1">{new Date().toLocaleDateString()}</p>
              </div>
            </div>
            
            <div className="flex flex-col">
              <h3 className="text-lg md:text-xl font-bold mb-4">Assinatura Digital (Tela)</h3>
              <div className="border-2 border-gray-300 rounded-xl bg-white overflow-hidden mb-4">
                <SignatureCanvas 
                  ref={sigCanvas} 
                  canvasProps={{className: 'w-full h-48 md:h-64'}} 
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-3 md:space-x-4">
                <button onClick={() => sigCanvas.current?.clear()} className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-medium transition-colors text-sm md:text-base">
                  Limpar
                </button>
                <button onClick={saveConsentForm} className="flex-1 px-4 py-2.5 bg-gray-900 hover:bg-gray-800 text-white rounded-xl font-medium transition-colors text-sm md:text-base">
                  Salvar Termo e Gerar PDF
                </button>
              </div>
              
              <div className="mt-8">
                <h4 className="font-semibold text-gray-700 mb-4">Termos Salvos</h4>
                <ul className="space-y-2">
                  {forms.map(f => (
                    <li key={f.id} className="p-3 md:p-4 bg-gray-50 rounded-xl flex items-center justify-between text-sm">
                      <span className="truncate pr-4">{f.title}</span>
                      <a href={f.pdf_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline whitespace-nowrap">Ver PDF</a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'pacotes' && (
           <div>
             <h3 className="text-lg md:text-xl font-bold mb-4 md:mb-6">Controle de Pacotes</h3>
             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
               {packages.map(pkg => (
                 <div key={pkg.id} className="p-4 md:p-6 border border-gray-200 rounded-2xl">
                    <h4 className="font-bold text-base md:text-lg">{pkg.name}</h4>
                    <div className="mt-4 flex items-end justify-between">
                       <div>
                         <p className="text-xs md:text-sm text-gray-500 mb-1">Sessões Realizadas</p>
                         <p className="text-xl md:text-2xl font-semibold">{pkg.used_sessions} / {pkg.total_sessions}</p>
                       </div>
                       <button 
                          onClick={() => {
                            fetch(`/api/packages/${pkg.id}/use`, { method: 'PUT' }).then(fetchPatientData);
                          }}
                          className="px-3 md:px-4 py-1.5 md:py-2 bg-blue-50 text-blue-700 rounded-xl font-medium hover:bg-blue-100 text-sm md:text-base"
                          disabled={pkg.used_sessions >= pkg.total_sessions}
                       >
                          Baixa
                       </button>
                    </div>
                 </div>
               ))}
             </div>
           </div>
        )}

        {activeTab === 'prontuario' && (
          <AnamnesisForm patientId={id!} />
        )}
        
        {activeTab === 'plano' && (
          <ApplicationPlanForm patientId={id!} />
        )}
        
        {activeTab === 'orcamentos' && (
          <BudgetsTab patientId={id!} />
        )}
      </div>
    </div>
  );
}
