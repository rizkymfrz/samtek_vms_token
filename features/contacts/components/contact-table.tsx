import {
  ActivityIcon,
  CalendarIcon,
  ContactIcon,
  EllipsisIcon,
  MessageCircleIcon,
  Trash2Icon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/format-date";
import { CHANNEL_LABEL } from "../lib/edit-contact";
import type { ContactRecord, UserOption } from "../types";

export const ContactTable = ({
  contacts,
  users,
  onSelect,
  onDelete,
}: {
  contacts: ContactRecord[];
  users: UserOption[];
  onSelect: (contact: ContactRecord) => void;
  onDelete: (contact: ContactRecord) => void;
}) => {
  const userName = new Map(users.map((user) => [user.id, user.name]));
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead icon={ContactIcon}>Contact</TableHead>
          <TableHead icon={MessageCircleIcon}>Channels</TableHead>
          <TableHead icon={ActivityIcon}>Status</TableHead>
          <TableHead icon={CalendarIcon}>Created</TableHead>
          <TableHead icon={EllipsisIcon} className="text-right">
            Actions
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {contacts.map((contact) => (
          <TableRow
            key={contact.id}
            tabIndex={0}
            onClick={() => onSelect(contact)}
            onKeyDown={(event) =>
              event.target === event.currentTarget &&
              event.key === "Enter" &&
              onSelect(contact)
            }
            className="cursor-pointer outline-none focus-visible:bg-muted"
          >
            <TableCell>
              <div className="flex flex-col">
                <span className="font-medium">{contact.name}</span>
                {contact.userId && (
                  <span className="text-muted-foreground">
                    {userName.get(contact.userId) ?? "Unknown user"}
                  </span>
                )}
              </div>
            </TableCell>
            <TableCell>
              {contact.channels.length === 0 ? (
                <span className="text-muted-foreground">No channels</span>
              ) : (
                <div className="flex flex-wrap gap-1">
                  {contact.channels.map((channel) => (
                    <Badge
                      key={channel.id}
                      variant={channel.isActive ? "secondary" : "outline"}
                      title={channel.address}
                    >
                      {CHANNEL_LABEL[channel.channel]}
                    </Badge>
                  ))}
                </div>
              )}
            </TableCell>
            <TableCell>
              <Badge variant={contact.isActive ? "default" : "secondary"}>
                {contact.isActive ? "Active" : "Inactive"}
              </Badge>
            </TableCell>
            <TableCell className="text-muted-foreground tabular-nums">
              {formatDate(contact.createdAt)}
            </TableCell>
            <TableCell onClick={(event) => event.stopPropagation()}>
              <div className="flex items-center justify-end gap-2">
                <Button
                  variant="destructive"
                  size="icon"
                  aria-label={`Delete ${contact.name}`}
                  title={`Delete ${contact.name}`}
                  onClick={() => onDelete(contact)}
                >
                  <Trash2Icon />
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};
