import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const POSTS = [
  { caption: "New winter collection is here", platform: "Facebook, Instagram", date: "24 Dec", status: "Published" },
  { caption: "Free delivery this weekend", platform: "Facebook", date: "28 Dec", status: "Scheduled" },
  { caption: "Customer reviews", platform: "Instagram", date: "-", status: "Draft" },
];

export function RecentPosts() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent posts</CardTitle>
        <CardDescription>Sample data</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Caption</TableHead>
              <TableHead>Platform</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {POSTS.map((post) => (
              <TableRow key={post.caption}>
                <TableCell className="font-medium">{post.caption}</TableCell>
                <TableCell>{post.platform}</TableCell>
                <TableCell>{post.date}</TableCell>
                <TableCell>
                  <Badge variant="outline">{post.status}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
