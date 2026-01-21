import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Tenant, Location, BusinessEntity } from "@shared/schema";

interface TenantContextType {
  tenants: Tenant[];
  currentTenant: Tenant | null;
  setCurrentTenant: (tenant: Tenant) => void;
  locations: Location[];
  currentLocation: Location | null;
  setCurrentLocation: (location: Location | null) => void;
  businessEntities: BusinessEntity[];
  isLoading: boolean;
}

const TenantContext = createContext<TenantContextType | undefined>(undefined);

export function TenantProvider({ children }: { children: ReactNode }) {
  const [currentTenant, setCurrentTenant] = useState<Tenant | null>(null);
  const [currentLocation, setCurrentLocation] = useState<Location | null>(null);

  const { data: tenants = [], isLoading: tenantsLoading } = useQuery<Tenant[]>({
    queryKey: ["/api/tenants"],
  });

  const { data: locations = [] } = useQuery<Location[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "locations"],
    enabled: !!currentTenant,
  });

  const { data: businessEntities = [] } = useQuery<BusinessEntity[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "business-entities"],
    enabled: !!currentTenant,
  });

  useEffect(() => {
    if (tenants.length > 0 && !currentTenant) {
      setCurrentTenant(tenants[0]);
    }
  }, [tenants, currentTenant]);

  useEffect(() => {
    if (locations.length > 0 && !currentLocation) {
      setCurrentLocation(locations[0]);
    }
  }, [locations, currentLocation]);

  return (
    <TenantContext.Provider
      value={{
        tenants,
        currentTenant,
        setCurrentTenant,
        locations,
        currentLocation,
        setCurrentLocation,
        businessEntities,
        isLoading: tenantsLoading,
      }}
    >
      {children}
    </TenantContext.Provider>
  );
}

export function useTenant() {
  const context = useContext(TenantContext);
  if (!context) {
    throw new Error("useTenant must be used within a TenantProvider");
  }
  return context;
}
