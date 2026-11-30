export type RoutedTask = 'general' | 'complaint' | 'form_assistance' | 'document_explanation' | 'government_guidance'
export function inferTaskType(message: string): RoutedTask
