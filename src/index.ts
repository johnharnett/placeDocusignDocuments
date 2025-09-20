//export const Greeter = (name: string) => `Hello ${name}`; 
import {generateEnvelope} from  "../lib/envelopeApi"

export const Greeter  = (name: string) => {
  return new Promise<string>((resolve,reject) => {
     setTimeout(() => resolve(`Hello ${name}`),1000);
  })
}

export interface DeclarationDocument {
   documentBase64: string;
   name: string;
   fileExtension: string;
   documentId: string;
}

export interface RecipientDistribution {
  signerEmail: string;
  signerName: string;
  ccEmail: string;
  ccName: string;
  status?: 'created' | 'sent';
}

export interface TabsOptions {
  anchorString?: string;
  anchorXOffset?: string | number;
  anchorYOffset?: string | number;
  anchorUnits?: string;
  xPosition?: number;
  yPosition?: number;
  pageNumber?: number;
}

export interface SendDeclarationOptions {
  recipients: RecipientDistribution;
  status?: 'created' | 'sent';
  tabs?: TabsOptions;
}

export const sendDeclaration  = async (
  documents: DeclarationDocument[],
  options: SendDeclarationOptions
) => {
  if (!options || !options.recipients) {
    throw new Error('options.recipients is required');
  }
  const { recipients } = options;
  const missing: string[] = [];
  if (!recipients.signerEmail) missing.push('recipients.signerEmail');
  if (!recipients.signerName) missing.push('recipients.signerName');
  if (!recipients.ccEmail) missing.push('recipients.ccEmail');
  if (!recipients.ccName) missing.push('recipients.ccName');
  if (missing.length) {
    throw new Error(`Missing required fields: ${missing.join(', ')}`);
  }

  const distribution = {
    ...recipients,
    ...(options.status ? { status: options.status } : {}),
  };
  const tabsOptions = options.tabs || {};
  return await generateEnvelope(documents, distribution, tabsOptions)
}
