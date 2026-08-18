import { FormEvent, useState } from "react";
import { Link } from "wouter";
import { MessageCircle, Plus, Send, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";

export default function Groups() {
  const { isAuthenticated, user } = useAuth();
  const { data: groups, refetch } = trpc.groups.list.useQuery();
  const [selected, setSelected] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [body, setBody] = useState("");
  const selectedGroup = groups?.find((group) => group.id === selected);
  const { data: groupComments, refetch: refetchComments } = trpc.groups.comments.useQuery({ groupId: selected ?? 0 }, { enabled: !!selected });
  const create = trpc.groups.create.useMutation({ onSuccess: async () => { setName(""); setSlug(""); setDescription(""); await refetch(); } });
  const join = trpc.groups.join.useMutation();
  const addComment = trpc.groups.addComment.useMutation({ onSuccess: async () => { setBody(""); await refetchComments(); } });
  const submitGroup = (event: FormEvent) => { event.preventDefault(); create.mutate({ name, slug, description }); };
  return <main className="groups-page"><Link className="back-link" href="/">← Back to the desk</Link><header className="article-header groups-header"><p className="eyebrow">Reader communities</p><h1>Groups for careful conversation.</h1><p className="article-summary">Join a moderated space around a subject, region, or cultural interest. New groups and posts are reviewed before appearing publicly.</p></header><div className="groups-layout"><section><div className="section-heading"><div><p className="eyebrow">Open rooms</p><h2>Interest groups</h2></div><Users size={25} /></div>{groups?.length ? <div className="groups-grid">{groups.map((group) => <article className={`group-card ${selected === group.id ? "selected" : ""}`} key={group.id}><p className="eyebrow">Group</p><h3>{group.name}</h3><p>{group.description}</p><small>Created by {group.creatorName ?? "reader"}</small><div className="group-card-actions"><Button variant="outline" onClick={() => setSelected(group.id)}><MessageCircle size={15} /> Open</Button>{isAuthenticated ? <Button onClick={() => join.mutate({ groupId: group.id })}>Join</Button> : <Button onClick={() => startLogin()}>Sign in</Button>}</div></article>)}</div> : <div className="empty-state"><h3>No groups yet.</h3><p>Be the first to suggest a moderated interest group.</p></div>}</section><aside className="group-sidebar">{selectedGroup ? <div className="group-discussion"><p className="eyebrow">Selected room</p><h2>{selectedGroup.name}</h2><p className="quiet">{selectedGroup.description}</p>{isAuthenticated ? <form className="feedback-form" onSubmit={(event) => { event.preventDefault(); addComment.mutate({ groupId: selectedGroup.id, body }); }}><Textarea value={body} onChange={(event) => setBody(event.target.value)} placeholder="Write a respectful post…" /><Button disabled={addComment.isPending || body.trim().length < 2}><Send size={15} />Post for review</Button></form> : <div className="login-prompt"><p>Sign in to join this room.</p><Button onClick={() => startLogin()}>Sign in</Button></div>}{groupComments?.length ? <div className="comments-list">{groupComments.map((comment) => <div className="comment" key={comment.id}><div><strong>{comment.userName ?? "Reader"}</strong></div><p>{comment.body}</p></div>)}</div> : <p className="quiet">No approved posts yet.</p>}</div> : <div className="group-sidebar-empty"><Plus size={24} /><p>Select a group to read its discussion.</p></div>}{isAuthenticated && <form className="group-create" onSubmit={submitGroup}><p className="eyebrow">Suggest a group</p><h3>Start a new room</h3><Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Group name" required /><Input value={slug} onChange={(event) => setSlug(event.target.value)} placeholder="url-slug" pattern="[a-z0-9-]+" required /><Textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Purpose and moderation scope" required /><Button disabled={create.isPending}><Plus size={15} />Submit for review</Button></form>}</aside></div></main>;
}
