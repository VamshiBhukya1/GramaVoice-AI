const complaint = /\b(complain|complaint|report (?:an? )?(?:issue|problem)|garbage|trash|rubbish|water supply|no water|electricity(?: outage| problem| issue)?|power cut|streetlight|pothole|village road)\b/i
const document = /\b(explain|read|summari[sz]e|translate|understand).{0,24}\b(pdf|document|letter|notice|paperwork)\b|\b(pdf|document|letter|notice)\b.{0,24}\b(explain|read|summari[sz]e|translate|understand)\b/i
const form = /\b(fill (?:out|in)|help me fill|complete (?:this )?(?:form|application)|application form|form field|open (?:a |an )?(?:bank )?account|bank account|account opening|passbook|cheque book|checkbook|debit card|atm card|address change|change of address|bank.{0,30}(?:application|request|letter)|application.{0,30}bank|bank manager|kyc (?:documents?|guidance)|pension|apply for (?:a |an )?(?:government )?scheme)\b|(?:form|application).{0,16}(?:fill|complete)/i
const guidance = /\b(government|public service|welfare scheme|eligibility|certificate|ration card|pension scheme|how do i apply|where do i apply|documents required)\b/i
const nativeComplaint = /\u0c2b\u0c3f\u0c30\u0c4d\u0c2f\u0c3e\u0c26\u0c41|\u0936\u093f\u0915\u093e\u092f\u0924|\u0baa\u0bc1\u0b95\u0bbe\u0bb0\u0bcd|\u0ca6\u0cc2\u0cb0\u0cc1|\u0d2a\u0d30\u0d3e\u0d24\u0d3f/u
const nativeDocument = /\u0c2a\u0c24\u0c4d\u0c30\u0c02|\u0c35\u0c3f\u0c35\u0c30\u0c3f\u0c02\u0c1a|\u0926\u0938\u094d\u0924\u093e\u0935\u0947\u091c|\u0938\u092e\u091d|\u0b86\u0bb5\u0ba3\u0bae|\u0b86\u0bb5\u0ba3\u0ba4\u0bcd\u0ba4\u0bc8|\u0ca6\u0cbe\u0c96\u0cb2\u0cc6|\u0c30\u0d47\u0d16|\u0d35\u0d3f\u0d36\u0d26\u0d40\u0d15\u0d30/u
const nativeForm = /\u0c2b\u0c3e\u0c30\u0c02|\u0c28\u0c3f\u0c02\u0c2a|\u0c26\u0c30\u0c16\u0c3e\u0c38\u0c4d\u0c24\u0c41.{0,16}\u0c2b\u0c3e\u0c30\u0c02|\u0906\u0935\u0947\u0926\u0928|\u092b\u0949\u0930\u094d\u092e|\u0baa\u0b9f\u0bbf\u0bb5\u0bae|\u0c85\u0cb0\u0ccd\u0c9c\u0cbf|\u0d2b\u0d4b\u0d02/u
const nativeGuidance = /\u0c26\u0c30\u0c16\u0c3e\u0c38\u0c4d\u0c24\u0c41|\u0c2a\u0c25\u0c15\u0c02|\u0938\u0930\u0915\u093e\u0930|\u092f\u094b\u091c\u0928\u093e|\u0b85\u0bb0\u0b9a\u0bc1|\u0cb8\u0cb0\u0c95\u0cbe\u0cb0|\u0d38\u0d30\u0d4d\u0d15\u0d4d\u0d15\u0d3e\u0d30/u

export function inferTaskType(message) {
  const clean = typeof message === 'string' ? message.trim() : ''
  if (!clean) return 'general'
  if (complaint.test(clean) || nativeComplaint.test(clean)) return 'complaint'
  if (document.test(clean) || nativeDocument.test(clean)) return 'document_explanation'
  if (form.test(clean) || nativeForm.test(clean)) return 'form_assistance'
  if (guidance.test(clean) || nativeGuidance.test(clean)) return 'government_guidance'
  return 'general'
}