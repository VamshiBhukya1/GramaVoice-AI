import type { AssistantResult, FormSchema, LanguageName, TaskType } from '../types'

const nameInstructions: Record<LanguageName, string> = {
  English: 'Write your full name in this field. Tell me your name.',
  Telugu: 'ఇక్కడ మీ పూర్తి పేరు రాయాలి. మీ పేరు చెప్పండి.',
  Hindi: 'इस जगह अपना पूरा नाम लिखें। कृपया अपना नाम बताइए।',
  Tamil: 'இந்த இடத்தில் உங்கள் முழுப் பெயரை எழுதுங்கள். உங்கள் பெயரைச் சொல்லுங்கள்.',
  Kannada: 'ಈ ಜಾಗದಲ್ಲಿ ನಿಮ್ಮ ಪೂರ್ಣ ಹೆಸರನ್ನು ಬರೆಯಿರಿ. ನಿಮ್ಮ ಹೆಸರನ್ನು ಹೇಳಿ.',
  Malayalam: 'ഈ സ്ഥലത്ത് നിങ്ങളുടെ മുഴുവൻ പേര് എഴുതുക. നിങ്ങളുടെ പേര് പറയൂ.',
}

const formLabels: Record<LanguageName, string[]> = {
  English: ['Applicant full name', 'Village or locality', 'Address', 'Reason for application', 'Application date'],
  Telugu: ['దరఖాస్తుదారుని పూర్తి పేరు', 'గ్రామం లేదా ప్రాంతం', 'చిరునామా', 'దరఖాస్తు కారణం', 'దరఖాస్తు తేదీ'],
  Hindi: ['आवेदक का पूरा नाम', 'गाँव या इलाका', 'पता', 'आवेदन का कारण', 'आवेदन की तारीख'],
  Tamil: ['விண்ணப்பதாரரின் முழுப் பெயர்', 'கிராமம் அல்லது பகுதி', 'முகவரி', 'விண்ணப்பக் காரணம்', 'விண்ணப்ப தேதி'],
  Kannada: ['ಅರ್ಜಿದಾರರ ಪೂರ್ಣ ಹೆಸರು', 'ಹಳ್ಳಿ ಅಥವಾ ಪ್ರದೇಶ', 'ವಿಳಾಸ', 'ಅರ್ಜಿಯ ಕಾರಣ', 'ಅರ್ಜಿಯ ದಿನಾಂಕ'],
  Malayalam: ['അപേക്ഷകന്റെ പൂർണ്ണ പേര്', 'ഗ്രാമം അല്ലെങ്കിൽ പ്രദേശം', 'വിലാസം', 'അപേക്ഷയുടെ കാരണം', 'അപേക്ഷ തീയതി'],
}

const sampleDocumentText = 'Demo sample only: This example notice asks the reader to review the listed information and contact the issuing office if anything is unclear. It does not describe or interpret your uploaded file.'

export function createDemoFormSchema(language: LanguageName, title = 'Sample application form'): FormSchema {
  const labels = formLabels[language]
  return {
    formTitle: title,
    language,
    fields: [
      { id: 'applicantName', label: labels[0], type: 'text', required: true, explanation: nameInstructions[language] },
      { id: 'locality', label: labels[1], type: 'text', required: true, explanation: 'Write the name of your village or locality.' },
      { id: 'address', label: labels[2], type: 'textarea', required: false, explanation: 'Write your address. Do not include private details in the demo.' },
      { id: 'reason', label: labels[3], type: 'textarea', required: true, explanation: 'Briefly explain what you are applying for.' },
      { id: 'applicationDate', label: labels[4], type: 'date', required: false, explanation: 'Write today’s date if the form asks for it.' },
    ],
  }
}

export function createDemoAssistantResult({ message, language, taskType, formSchema, formValues = {}, activeFieldId, documentText }: {
  message: string
  language: LanguageName
  taskType: TaskType
  formSchema?: FormSchema
  formValues?: Record<string, string>
  activeFieldId?: string
  documentText?: string
}): AssistantResult {
  const te = language === 'Telugu'
  const lower = message.toLocaleLowerCase()

  if (taskType === 'form_assistance') {
    const schema = formSchema || createDemoFormSchema(language)
    const field = schema.fields.find(item => item.id === activeFieldId) || schema.fields.find(item => !formValues[item.id]?.trim()) || schema.fields[0]
    return {
      success: true, intent: 'form_assistance',
      reply: `Demo Mode sample: ${field?.explanation || nameInstructions[language]} ${te ? 'మీరు సిద్ధమైనప్పుడు సమాధానం చెప్పండి లేదా తదుపరి గడికి వెళ్లండి.' : 'Tell me your answer when you are ready, or move to the next field.'}`,
      needsFollowUp: false, followUpQuestion: '', language,
      fieldUpdates: activeFieldId && field && !/^(help|repeat|next|explain)/i.test(message.trim()) ? [{ fieldId: activeFieldId, value: message.trim() }] : [],
    }
  }

  if (taskType === 'complaint' || /complaint|ఫిర్యాదు/.test(lower)) {
    return {
      success: true, intent: 'complaint', reply: te ? 'Demo Mode నమూనా: మీ సమస్య, జరిగిన ప్రదేశం, తేదీ వివరాలను చేర్చి ఈ ముసాయిదాను సవరించండి.' : 'Demo Mode sample: Review this example and replace the placeholders with facts you confirm.',
      needsFollowUp: false, followUpQuestion: '', language, documentType: 'complaint',
      title: te ? 'ఫిర్యాదు నమూనా' : 'Sample complaint letter',
      content: te
        ? 'కు: సంబంధిత అధికారికి\nవిషయం: [సమస్య గురించి]\n\nగౌరవనీయులైన సర్/మేడమ్,\n\n[మీ ప్రాంతం]లో [సమస్య] గురించి మీ దృష్టికి తీసుకువస్తున్నాను. దయచేసి పరిశీలించి తగిన చర్య తీసుకోండి.\n\nధన్యవాదాలు,\n[మీ పేరు]'
        : 'To: The concerned authority\nSubject: [Brief description of the issue]\n\nDear Sir/Madam,\n\nI am writing to report [describe the issue] at [location]. Please review this concern and let me know the appropriate next steps.\n\nSincerely,\n[Your name]',
      missingInformation: ['Issue details', 'Location', 'Date (if relevant)', 'Your preferred contact method'],
      warnings: ['Demo sample only. Confirm all details and the correct recipient before sharing.'],
      editable: true,
    }
  }

  if (taskType === 'government_guidance' || /government|scheme|certificate|ప్రభుత్వ|పథకం/.test(lower)) {
    return {
      success: true, intent: 'government_guidance',
      reply: te ? 'Demo Mode నమూనా: ఖచ్చితమైన అర్హతలు, పత్రాలు, గడువులు మారవచ్చు. సంబంధిత అధికారిక కార్యాలయంలో ధృవీకరించండి.' : 'Demo Mode sample: Requirements vary by service and location. Confirm current details with the official service office.',
      needsFollowUp: false, followUpQuestion: '', language,
      serviceTitle: te ? 'ప్రభుత్వ దరఖాస్తు మార్గదర్శకం (నమూనా)' : 'Government application guidance (sample)',
      explanation: te ? 'ఇది సాధారణ నమూనా మాత్రమే; నిర్దిష్ట పథకం లేదా అర్హత గురించి హామీ కాదు.' : 'This is a general example, not confirmation of a specific scheme or eligibility.',
      steps: te
        ? ['మీకు కావలసిన సేవ పేరును గుర్తించండి.', 'మీ ప్రాంతానికి సంబంధించిన అధికారిక వెబ్‌సైట్ లేదా కార్యాలయాన్ని కనుగొనండి.', 'అక్కడి ప్రస్తుత సూచనలు, పత్రాల జాబితాను ధృవీకరించండి.', 'సమర్పించే ముందు దరఖాస్తులోని వివరాలను పరిశీలించండి.']
        : ['Identify the exact service you need.', 'Find the official website or office for your location.', 'Confirm its current instructions and document list.', 'Review your application before you submit it.'],
      documents: [], notes: [te ? 'ఈ నమూనా అధికారిక సలహా కాదు.' : 'This sample is not official advice.'],
      verificationNotice: te ? 'ప్రస్తుత నియమాలను సంబంధిత అధికారిక కార్యాలయంలో ధృవీకరించండి.' : 'Verify current rules with the relevant official office.',
    }
  }

  if (taskType === 'document_explanation' || /document|notice|పత్రం/.test(lower)) {
    const suppliedText = documentText?.trim()
    return {
      success: true, intent: 'document_explanation',
      reply: te ? 'Demo Mode నమూనా: ఇది మీ పత్రం యొక్క నిజమైన విశ్లేషణ కాదు. Live AI ఉపయోగించండి లేదా పత్రంలోని పాఠ్యాన్ని సమర్పించండి.' : 'Demo Mode sample: This is not an analysis of your actual document. Use Live AI or submit document text for an explanation.',
      needsFollowUp: false, followUpQuestion: '', language,
      summary: suppliedText
        ? (te ? 'మీరు పాఠ్యాన్ని అందించారు. ఈ డెమో దానిని అర్థం చేసుకోదు; ఇది నమూనా వివరణ మాత్రమే.' : 'You supplied text. This demo does not interpret it; this is an example explanation only.')
        : (te ? 'నమూనా: పత్రంలోని వివరాలను చదివి, సందేహం ఉంటే జారీ చేసిన కార్యాలయాన్ని సంప్రదించండి.' : 'Sample: Review the details in a document and contact its issuing office if anything is unclear.'),
      documentType: 'Sample document', documentClassification: 'informational',
      importantInformation: [te ? 'డెమో మోడ్‌లో అప్‌లోడ్ చేసిన ఫైల్ చదవబడదు.' : 'Uploaded files are not read in Demo Mode.'],
      difficultTerms: [], datesAndDeadlines: [], actionsRequired: [], questionsToAsk: [],
      limitation: sampleDocumentText, documentContext: suppliedText || sampleDocumentText,
    }
  }

  if (taskType === 'application' || /bank|account|application|దరఖాస్తు|బ్యాంక్/.test(lower)) {
    return {
      success: true, intent: 'application',
      reply: te ? 'Demo Mode నమూనా: బ్యాంక్ దరఖాస్తులో మీ వివరాలు ఎలా నింపాలో ఒక్కో గడిగా చూపిస్తాను. ఖాతా నంబర్లు, PINలు లేదా OTPలు ఇక్కడ ఇవ్వవద్దు.' : 'Demo Mode sample: I can walk you through a sample bank application one field at a time. Do not share account numbers, PINs, or OTPs here.',
      needsFollowUp: false, followUpQuestion: '', language,
    }
  }

  return {
    success: true, intent: 'general_assistance',
    reply: te ? 'Demo Mode నమూనా: ఇది ముందుగా సిద్ధం చేసిన ప్రదర్శన. సహాయం కోసం Live AI ఎంచుకోండి.' : 'Demo Mode sample: This is a prepared demonstration. Choose Live AI for a personalized response.',
    needsFollowUp: false, followUpQuestion: '', language,
  }
}

export function createDemoDocumentResult(language: LanguageName, _action: 'explain' | 'extract' | 'summarize' | 'translate' | 'identify_fields'): AssistantResult {
  const te = language === 'Telugu'
  return {
    success: true, intent: 'document_explanation',
    reply: te ? 'Demo Mode నమూనా: అప్‌లోడ్ చేసిన ఫైల్‌ను ఈ మోడ్ చదవదు.' : 'Demo Mode sample: The uploaded file is not read in this mode.',
    summary: te ? 'ఇది నమూనా పత్ర వివరణ మాత్రమే; మీ ఫైల్‌లోని సమాచారం ఇందులో లేదు.' : 'This is a sample document explanation; it does not contain information from your file.',
    needsFollowUp: false, followUpQuestion: '', language,
    documentType: 'Sample document',
    documentClassification: 'unclear',
    importantInformation: [te ? 'నిజమైన పత్ర విశ్లేషణ కోసం Live AI ఎంచుకోండి.' : 'Choose Live AI for analysis of the actual document.'],
    difficultTerms: [], datesAndDeadlines: [], actionsRequired: [], questionsToAsk: [],
    limitation: sampleDocumentText,
  }
}
