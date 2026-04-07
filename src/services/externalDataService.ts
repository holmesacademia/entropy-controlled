
import { PrincipleData, Principle } from '../types';

const ENDPOINT = '/api/framework-data';

export interface ExternalData {
  principles: any[];
  mandates: any[];
  drivers: any[];
}

export async function fetchExternalFrameworkData(): Promise<PrincipleData[] | null> {
  // We have moved offline, so we just use the local constants instead.
  console.log("Using local framework data from constants.ts");
  return null;
}

function transformExternalData(data: any): PrincipleData[] {
  if (!data || typeof data !== 'object') {
    console.error('Invalid data format received from external source');
    return [];
  }

  const categories: { [key: string]: Principle[] } = {};

  // Support both camelCase and PascalCase/lowercase from the sheet
  const principlesList = data.principles || data.Principles || [];
  const mandatesList = data.mandates || data.Mandates || [];
  const driversList = data.drivers || data.Drivers || [];

  principlesList.forEach((p: any) => {
    const category = p.category || 'General';
    if (!categories[category]) {
      categories[category] = [];
    }

    // Find mandates and drivers for this principle
    const principleMandates = mandatesList
      .filter((m: any) => m.principleName === p.name || m.principle === p.name)
      .map((m: any) => m.mandate || m.name);
    
    const principleDrivers = driversList
      .filter((d: any) => d.principleName === p.name || d.principle === p.name)
      .map((d: any) => d.driver || d.name);

    // Combine them into the mandates array as expected by the app
    const combinedMandates = Array.from(new Set([...principleMandates, ...principleDrivers]));

    categories[category].push({
      name: p.name,
      definition: p.definition || p.description,
      systemLogic: p.systemLogic || p.logic,
      mandates: combinedMandates,
      // Add a context field for filtering if available
      context: p.context || 'Both' 
    } as any);
  });

  return Object.entries(categories).map(([category, principles]) => ({
    category,
    principles
  }));
}

export function filterFrameworkData(data: PrincipleData[], context: 'branding' | 'spatial'): PrincipleData[] {
  return data.map(cat => ({
    ...cat,
    principles: cat.principles.filter((p: any) => {
      if (!p.context || p.context === 'Both') return true;
      return p.context.toLowerCase() === context.toLowerCase();
    })
  })).filter(cat => cat.principles.length > 0);
}
