import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface SettingsSectionPlaceholderProps {
  id: string;
  title: string;
  description: string;
  comingSoon: string;
}

export function SettingsSectionPlaceholder({
  id,
  title,
  description,
  comingSoon,
}: SettingsSectionPlaceholderProps) {
  return (
    <Card id={id} className="scroll-mt-24">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">{comingSoon}</p>
      </CardContent>
    </Card>
  );
}
