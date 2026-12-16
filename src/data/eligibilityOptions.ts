export const STATES_OPTIONS = [
  'Andhra Pradesh',
  'Telangana',
  'Tamil Nadu',
  'Karnataka',
  'Kerala',
  'Maharashtra',
  'Odisha',
  'Uttar Pradesh',
  'Bihar',
  'West Bengal',
  'Rajasthan',
  'Gujarat',
  'Delhi',
  'Other Indian State / UT',
] as const

export const EDUCATION_OPTIONS = [
  { value: 'class_9', label: 'Class IX (Regular School)' },
  { value: 'school_9_12', label: 'Classes X–XII (Regular School)' },
  { value: 'class_11_12', label: 'Class XI / XII (Intermediate)' },
  { value: 'iti', label: 'ITI Course' },
  { value: 'diploma_year1', label: 'Polytechnic / Technical Diploma (1st Year)' },
  { value: 'diploma_lateral', label: 'Technical Diploma (2nd Year Lateral)' },
  { value: 'ug_technical_year1', label: 'Technical / Engineering Degree (1st Year)' },
  { value: 'ug_technical_lateral', label: 'Technical Degree (2nd Year Lateral)' },
  { value: 'ug_year1', label: 'General UG Degree (1st Year)' },
  { value: 'ug_final', label: 'UG Degree (Final Year)' },
  { value: 'ug', label: 'UG Degree (Continuing Year)' },
  { value: 'graduate', label: 'Graduate (Bachelor Completed)' },
  { value: 'pg', label: 'Postgraduate Degree' },
  { value: 'phd', label: 'Ph.D. / Doctoral Program' },
] as const

export const CATEGORY_OPTIONS = [
  'General',
  'SC',
  'ST',
  'BC',
  'OBC',
  'EBC',
  'Kapu',
  'Minority',
  'DNT',
  'Brahmin',
  'PwD',
] as const

export const GENDER_OPTIONS = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'other', label: 'Other' },
] as const
