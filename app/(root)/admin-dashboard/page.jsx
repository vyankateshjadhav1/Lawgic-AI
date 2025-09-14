import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Calendar, Clock } from "lucide-react";

import { AvailabilitySettings } from "@/components/availibilty";
import LawyerAppointmentsList from "@/components/appointments";


export default function AdminDashboardPage() {
  return (
    <Tabs
      defaultValue="appointments"
      className="grid grid-cols-1 md:grid-cols-4 gap-6"
    >
      <TabsList className="md:col-span-1 bg-muted/30 border h-14 md:h-32 flex sm:flex-row md:flex-col w-full p-2 md:p-1 rounded-md md:space-y-2 sm:space-x-2 md:space-x-0">
        <TabsTrigger
          value="appointments"
          className="flex-1 md:flex md:items-center md:justify-start md:px-4 md:py-3 w-full"
        >
          <Calendar className="h-4 w-4 mr-2 hidden md:inline" />
          <span>Booked Appointments</span>
        </TabsTrigger>
        
      </TabsList>
      <div className="md:col-span-3">
        <TabsContent value="appointments" className="border-none p-0">
          <LawyerAppointmentsList />
        </TabsContent>
        
      </div>
    </Tabs>
  );
}