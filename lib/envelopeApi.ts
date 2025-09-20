/* eslint-disable @typescript-eslint/no-explicit-any */
const docusign: any = require('docusign-esign');
const fs: any = require('fs');
const dsConfig = require('../src/config.js').config;

export interface Distribution {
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

export interface DeclarationDocument {
  documentBase64: string;
  name: string;
  fileExtension: string;
  documentId: string;
}

// Minimal shape of the DocuSign Envelopes API used here
export interface EnvelopesApiLike {
  createEnvelope: (
    accountId: string,
    args: { envelopeDefinition: any }
  ) => Promise<{ envelopeId: string } | any>;
}

// A strongly-typed signature for the envelope creator used by the login wrapper
export type CreateEnvelopeFn = (
  args: { accountId: string },
  envelopesApi: EnvelopesApiLike,
  documents: DeclarationDocument[],
  distribution: Distribution,
  tabsOptions: TabsOptions
) => Promise<{ envelopeId: string }>;

const getEnvelopeApi = ({ basePath, accessToken }: { basePath: string; accessToken: string }): EnvelopesApiLike => {
  const dsApiClient = new docusign.ApiClient();
  dsApiClient.setBasePath(basePath);
  dsApiClient.addDefaultHeader('Authorization', 'Bearer ' + accessToken);
  return new docusign.EnvelopesApi(dsApiClient) as EnvelopesApiLike;
};

const getAccountInfo = async (): Promise<{ accountId: string; accessToken: string; basePath: string }> => {
  const client = new docusign.ApiClient();
  // dsConfig.dsOauthServer is a full URL; SDK expects host only
  client.setOAuthBasePath(String(dsConfig.dsOauthServer).replace('https://', ''));

  const privateKey = fs.readFileSync(dsConfig.privateKeyLocation);
  const jwtLifeSec = 10 * 60; // 10 minutes

  const results = await client.requestJWTUserToken(
    dsConfig.dsClientId,
    dsConfig.impersonatedUserGuid,
    'signature',
    privateKey,
    jwtLifeSec
  );

  const accessToken = results.body.access_token;
  const userInfo = await client.getUserInfo(accessToken);

  const targetAccountId = dsConfig.targetAccountId;
  const account = targetAccountId
    ? userInfo.accounts.find((a: any) => a.accountId == targetAccountId)
    : userInfo.accounts.find((a: any) => a.isDefault === 'true') || userInfo.accounts[0];

  if (!account) throw new Error('Target account not found');

  const basePath = account.baseUri + '/restapi';
  return { accountId: account.accountId, accessToken, basePath };
};

// Create and send an envelope
const createEnvelope: CreateEnvelopeFn = async (
  args,
  envelopesApi,
  documents,
  distribution = {} as any,
  tabsOptions = {}
) => {
  try {
    const docIds = Array.isArray(documents) ? documents.map((d) => d && d.documentId).filter(Boolean) : [];
    console.log(`Preparing envelope: documents=${docIds.length}, ids=[${docIds.join(',')}]`);
  } catch {
    // ignore logging failures
  }

  // Step 1: envelope definition
  const envelope = makeEnvelope(distribution, tabsOptions);
  envelope.documents = documents as any; // structure matches DocuSign.Document[]

  // Step 2: create the envelope
  let results: any;
  try {
    results = await envelopesApi.createEnvelope(args.accountId, { envelopeDefinition: envelope });
  } catch (e: any) {
    const err = e && e.response && e.response.body ? e.response.body : e;
    const message = `Failed to create envelope: ${err && err.message ? err.message : 'unknown error'}`;
    const wrapped: any = new Error(message);
    wrapped.cause = err;
    throw wrapped;
  }
  if (!results || !results.envelopeId) {
    throw new Error('Failed to create envelope: no envelopeId returned');
  }
  const envelopeId: string = results.envelopeId;
  console.log(`Envelope was created. EnvelopeId ${envelopeId}`);
  return { envelopeId };
};

function makeEnvelope(distribution: Distribution = {} as any, tabsOptions: TabsOptions = {}): any {
  const defaults: Distribution = { signerEmail: '', signerName: '', ccEmail: '', ccName: '', status: 'created' };
  const merged = Object.assign({}, defaults, distribution);
  const { signerEmail, signerName, ccName, ccEmail, status } = merged;

  const env = new docusign.EnvelopeDefinition();
  env.emailSubject = 'Please sign this document set';

  const signers = getSigners({ signerEmail, signerName, ccName, ccEmail });
  signers[0].tabs = getTabs(tabsOptions);

  env.recipients = recipients(signers, getCcers({ ccName, ccEmail }));
  env.status = status || 'created';
  return env;
}

const getSigners = (args: { signerEmail: string; signerName: string; ccName: string; ccEmail: string }) => {
  const signer = docusign.Signer.constructFromObject({
    email: args.signerEmail,
    name: args.signerName,
    recipientId: '1',
    routingOrder: '1',
  });
  return [signer];
};

const getCcers = ({ ccEmail, ccName }: { ccEmail: string; ccName: string }) => {
  const cc1 = new docusign.CarbonCopy();
  cc1.email = ccEmail;
  cc1.name = ccName;
  cc1.routingOrder = '2';
  cc1.recipientId = '2';
  return [cc1];
};

const getTabs = (tabsOptions: TabsOptions = {}): any => {
  const {
    anchorString = '**signature_1**',
    anchorYOffset = '10',
    anchorXOffset = '20',
    anchorUnits = 'pixels',
    xPosition,
    yPosition,
    pageNumber,
  } = tabsOptions || {};

  let signHere1: any;
  if (typeof xPosition !== 'undefined' && typeof yPosition !== 'undefined') {
    const obj: any = { xPosition: String(xPosition), yPosition: String(yPosition) };
    if (pageNumber) obj.pageNumber = String(pageNumber);
    signHere1 = docusign.SignHere.constructFromObject(obj);
  } else {
    signHere1 = docusign.SignHere.constructFromObject({
      anchorString,
      anchorYOffset: String(anchorYOffset),
      anchorUnits,
      anchorXOffset: String(anchorXOffset),
    });
  }

  return docusign.Tabs.constructFromObject({ signHereTabs: [signHere1] });
};

const recipients = (signers: any[], carbonCopies: any[]) => {
  return docusign.Recipients.constructFromObject({ signers, carbonCopies });
};

function docusignLoginAndGetEnvelope(wrapped: CreateEnvelopeFn) {
  return async function (
    documents: DeclarationDocument[],
    distribution: Distribution,
    tabsOptions: TabsOptions
  ): Promise<{ envelopeId: string }> {
    const accountInfo = await getAccountInfo();
    const envelopesApi = getEnvelopeApi(accountInfo);
    return await wrapped({ accountId: accountInfo.accountId }, envelopesApi, documents, distribution, tabsOptions);
  };
}

export const generateEnvelope = docusignLoginAndGetEnvelope(createEnvelope);
