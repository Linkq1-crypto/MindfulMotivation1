import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Settings, Bell, Download } from "lucide-react";
import { UserPreferences } from "@shared/schema";
import { saveToLocalStorage } from "@/lib/utils";

function Profile() {
  const { toast } = useToast();

  const { data: userPreferences, isLoading } = useQuery<UserPreferences>({
    queryKey: ["/api/user/preferences"],
  });

  const [notificationTime, setNotificationTime] = useState("09:00");

  useEffect(() => {
    if (userPreferences?.notificationTime) {
      setNotificationTime(userPreferences.notificationTime);
    }
  }, [userPreferences?.notificationTime]);

  const updatePreferencesMutation = useMutation({
    mutationFn: async (preferences: Partial<UserPreferences>) => {
      await apiRequest("POST", "/api/user/preferences", preferences);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user/preferences"] });
      toast({
        title: "Preferences Updated",
        description: "Your settings have been saved successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to update preferences: ${error}`,
        variant: "destructive",
      });
    },
  });

  const syncOfflineDataMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest<{ success: boolean; data: unknown }>("POST", "/api/sync", {});
    },
    onSuccess: (result) => {
      saveToLocalStorage("motivame-offline-cache", result.data);
      toast({
        title: "Success",
        description: "Your data has been synchronized successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to sync data: ${error}`,
        variant: "destructive",
      });
    },
  });

  const handleToggleChange = (id: string, checked: boolean) => {
    updatePreferencesMutation.mutate({
      [id]: checked,
    });
  };

  const handleTimeSelect = (time: string) => {
    setNotificationTime(time);
    updatePreferencesMutation.mutate({
      notificationTime: time,
    });
  };

  const handleSyncData = () => {
    syncOfflineDataMutation.mutate();
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-10">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-heading font-semibold mb-6">Your Profile</h1>

      <div className="space-y-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center">
              <Bell className="h-5 w-5 mr-2" />
              Notification Settings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="daily-quotes" className="flex-1">
                  Receive daily quotes
                </Label>
                <Switch
                  id="daily-quotes"
                  checked={userPreferences?.dailyQuotes}
                  onCheckedChange={(checked) => handleToggleChange("dailyQuotes", checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="notification-time" className="flex-1">
                  Notification time
                </Label>
                <Select
                  value={notificationTime}
                  onValueChange={handleTimeSelect}
                  disabled={!userPreferences?.dailyQuotes}
                >
                  <SelectTrigger className="w-32">
                    <SelectValue placeholder="Select time" />
                  </SelectTrigger>
                  <SelectContent>
                    {["06:00", "07:00", "08:00", "09:00", "10:00", "12:00", "15:00", "18:00", "20:00"].map((time) => (
                      <SelectItem key={time} value={time}>
                        {time}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center">
              <Settings className="h-5 w-5 mr-2" />
              App Settings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="offline-access" className="flex-1">
                  Enable offline access
                </Label>
                <Switch
                  id="offline-access"
                  checked={userPreferences?.offlineAccess}
                  onCheckedChange={(checked) => handleToggleChange("offlineAccess", checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="auto-play" className="flex-1">
                  Auto-play audio
                </Label>
                <Switch
                  id="auto-play"
                  checked={userPreferences?.autoPlayAudio}
                  onCheckedChange={(checked) => handleToggleChange("autoPlayAudio", checked)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center">
              <Download className="h-5 w-5 mr-2" />
              Offline Data
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Sync your favorite quotes and audio tracks for offline access.
              </p>
              <Button
                onClick={handleSyncData}
                disabled={syncOfflineDataMutation.isPending}
                className="w-full"
              >
                {syncOfflineDataMutation.isPending ? "Syncing..." : "Sync Offline Data"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default Profile;
