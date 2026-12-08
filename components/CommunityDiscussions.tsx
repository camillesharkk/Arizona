import { createHash, randomUUID } from "node:crypto";
import Image from "next/image";
import Link from "next/link";
import { communityInsights } from "@/data/community-insights";
import { filterCommunitySources } from "@/lib/community-source-filter";
import { communityState } from "@/lib/community-access";
import { hasStatePro } from "@/lib/entitlements";
import { LearningUpgrade } from "@/components/LearningUpgrade";
import { communityDiscussionPath } from "@/lib/community-links";
import { communityStore, COMMUNITY_MAX_DEPTH, COMMUNITY_SAMPLE_POSTS, type CommunityInsightActivity, type CommunityPost } from "@/lib/community-store";
import { paths } from "@/lib/paths";
import { MemberUnlocked } from "@/components/MemberUnlocked";
import { getSession } from "@/lib/session";
import { CommunityComposer, CommunityLike, CommunityNickname, CommunityRemove, CommunityReport, CommunityShare } from "./CommunityPostForms";
import { CommunityInsightFeed } from "./CommunityInsightFeed";
import { CommunityAnnouncementPager } from "./CommunityAnnouncementPager";
import { PublicAvatar } from "./PublicAvatar";

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

function Message({ post }: { post: CommunityPost }) {
  if (post.deleted) return <p className="community-meta">Deleted reply</p>;
  return (
    <>
      {post.title && <h3>{post.title}</h3>}
      <p className="community-meta community-author">
        <PublicAvatar name={post.author} src={post.avatarUrl} size={26} />
        <span>{post.author} · <time dateTime={post.date}>{dateFormat.format(new Date(post.date))} UTC</time></span>
      </p>
      <p className="community-message">{post.body}</p>
    </>
  );
}

type DiscussionActions = {
  signedIn: boolean;
  banned: boolean;
  memberAccess: boolean;
  insightId: string | null;
  threadId: string | null;
  reportId: string | null;
  returnTo: string;
};

function signInFor(returnTo: string) {
  return paths.login + "?next=" + encodeURIComponent(returnTo);
}

function MessageActions({ post, context }: { post: CommunityPost; context: DiscussionActions }) {
  if (post.deleted) return null;
  return (
    <>
      {context.signedIn && context.memberAccess && !context.banned
        ? <CommunityLike id={post.id} likes={post.likes} liked={post.liked} target={post.title || `${post.author}’s message`} />
        : <span className="community-meta">{post.likes} {post.likes === 1 ? "like" : "likes"}</span>}
      {post.mine && context.memberAccess && <CommunityRemove id={post.id} root={post.depth === 0} />}
    </>
  );
}

function ReportAction({ post, context }: { post: CommunityPost; context: DiscussionActions }) {
  if (post.deleted) return null;
  const { signedIn, banned, reportId, returnTo, insightId, threadId } = context;
  if (signedIn) {
    return banned
      ? <button className="btn btn-ghost community-report-entry" type="button" disabled>Report</button>
      : <CommunityReport id={post.id} initiallyOpen={reportId === post.id} />;
  }
  const path = (threadId ? returnTo : communityDiscussionPath(insightId, post.id)).split("#")[0];
  const reportHref = path + (path.includes("?") ? "&" : "?") + "report=" + post.id + "#community-message-" + post.id;
  return <Link className="btn btn-ghost community-report-entry" href={signInFor(reportHref)}>Report</Link>;
}

function PostActions({ post, context }: { post: CommunityPost; context: DiscussionActions }) {
  const href = communityDiscussionPath(context.insightId, post.id);
  return (
    <div className="row community-post-actions">
      <MessageActions post={post} context={context} />
      <CommunityShare href={href} label="Share" />
      {!context.threadId && (
        <Link className="btn btn-ghost" href={href}>
          {post.replies} {post.replies === 1 ? "reply" : "replies"}
          <span className="visually-hidden"> to {post.title || `${post.author}’s comment`}</span>
        </Link>
      )}
      <ReportAction post={post} context={context} />
    </div>
  );
}

function Replies({ parentId, threadId, insightId, grouped, context }: {
  parentId: string;
  threadId: string;
  insightId: string | null;
  grouped: Map<string, CommunityPost[]>;
  context: DiscussionActions;
}) {
  const children = grouped.get(parentId);
  if (!children?.length) return null;
  return (
    <ul className="community-replies" role="list">
      {children.map((post) => (
        <li key={post.id} id={`community-message-${post.id}`}>
          <Message post={post} />
          <div className="row">
            <MessageActions post={post} context={context} />
            {!context.banned && !post.deleted && post.depth < COMMUNITY_MAX_DEPTH && (
              <Link className="btn btn-ghost" href={communityDiscussionPath(insightId, threadId, 0, post.id)}>
                {context.memberAccess ? "Reply" : "Draft reply"}<span className="visually-hidden"> to {post.author}</span>
              </Link>
            )}
            <ReportAction post={post} context={context} />
          </div>
          <Replies parentId={post.id} threadId={threadId} insightId={insightId} grouped={grouped} context={context} />
        </li>
      ))}
    </ul>
  );
}

export type CommunitySearchParams = Record<string, string | string[] | undefined>;
const idPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function CommunityDiscussions({ params }: { params: CommunitySearchParams }) {
  const insight = communityInsights.find((item) => item.id === params.insight);
  const insightId = insight?.id ?? null;
  const threadId = typeof params.discussion === "string" && idPattern.test(params.discussion) ? params.discussion : null;
  const page = typeof params.page === "string" && /^\d{1,4}$/.test(params.page) ? Math.max(0, Number(params.page) - 1) : 0;
  const overview = !insight && !threadId;
  const sources = overview ? filterCommunitySources(communityInsights, params) : undefined;
  const insights = insight ? [insight] : sources?.results ?? [];
  const heading = insight ? `Discussion: ${insight.title}` : "Community discussions";
  const [session, stateCode] = await Promise.all([getSession(), communityState(insightId)]);
  const memberAccess = Boolean(session && await hasStatePro(session.id, stateCode));
  const accountScope = session ? createHash("sha256").update(session.id).digest("hex") : null;
  let member: Awaited<ReturnType<ReturnType<typeof communityStore>["member"]>> | null = null;
  let posts: CommunityPost[] = [];
  let allReplies: CommunityPost[] = [];
  let more = false;
  let activity: CommunityInsightActivity[] | null = null;
  let memberHighlights: CommunityPost[] = [];
  let announcements: CommunityPost[] = [];
  let unavailable = !process.env.DATABASE_URL;
  if (!unavailable) {
    try {
      const store = communityStore();
      const viewer = session?.id ?? null;
      const account = viewer ? store.member(viewer, memberAccess) : null;
      const insightActivity = insights.length
        ? store.insightActivity(insights.map((item) => item.id), viewer, memberAccess).catch(() => null)
        : null;
      if (threadId) {
        const [thread, profile, counts] = await Promise.all([store.thread(insightId, threadId, viewer, memberAccess), account, insightActivity]);
        member = profile;
        activity = counts;
        if (thread) {
          posts = [thread.post];
          allReplies = thread.replies;
        }
      } else {
        const [feed, highlights, team, profile, counts] = await Promise.all([
          !memberAccess && overview
            ? store.samples().then(posts => ({ posts, more: false }))
            : store.list(insightId, viewer, page, false, memberAccess),
          memberAccess && overview && page > 0 ? store.list(null, viewer, 0, false, true) : null,
          memberAccess && overview ? store.list(null, viewer, 0, true, true) : null,
          account,
          insightActivity,
        ]);
        ({ posts, more } = feed);
        member = profile;
        activity = counts;
        if (overview) memberHighlights = highlights?.posts ?? posts;
        announcements = team?.posts ?? [];
      }
    } catch {
      // Leave the editorial feed available during a database interruption.
      unavailable = true;
    }
  }
  const grouped = new Map<string, CommunityPost[]>();
  for (const reply of allReplies) {
    if (!reply.parentId) continue;
    const siblings = grouped.get(reply.parentId) ?? [];
    siblings.push(reply);
    grouped.set(reply.parentId, siblings);
  }
  const replyTarget = allReplies.find((post) => post.id === params.reply && !post.deleted && post.depth < COMMUNITY_MAX_DEPTH);
  const returnTo = communityDiscussionPath(insightId, threadId, page, replyTarget?.id);
  const upgradeQuery = new URLSearchParams(returnTo.split("#")[0].split("?")[1]);
  if (sources) {
    for (const [key, value] of Object.entries(sources.filters)) if (value) upgradeQuery.set(key, value);
    if (sources.page > 1) upgradeQuery.set("sourcesPage", String(sources.page));
  }
  const upgradeReturn = paths.community + (upgradeQuery.size ? "?" + upgradeQuery : "") +
    (threadId && posts.length ? "#reply-composer" : threadId ? "#community-discussions" : "#discussion-composer");
  const context = {
    signedIn: Boolean(session),
    memberAccess,
    banned: member?.banned ?? false,
    insightId,
    threadId,
    reportId: typeof params.report === "string" && idPattern.test(params.report) ? params.report : null,
    returnTo,
  };
  const composer = {
    accountScope,
    hasNickname: Boolean(member?.nickname),
    banned: context.banned,
    memberAccess,
  };

  return (
    <>
    <CommunityInsightFeed insights={insights} sources={sources} activity={activity} memberPosts={memberHighlights}
      signedIn={memberAccess && !context.banned} showHighlights={overview}
      announcements={announcements.length ? (
        <CommunityAnnouncementPager titles={announcements.map(post => post.title ?? "Team announcement")}>
          {announcements.map(post => (
            <article key={post.id} className="card community-post" id={`community-message-${post.id}`}>
              <Message post={post} />
              <PostActions post={post} context={context} />
            </article>
          ))}
        </CommunityAnnouncementPager>
      ) : undefined} />
    <section className="community-discussions home-section" id="community-discussions" aria-labelledby="community-discussions-heading">
      <div className="community-discussions-header">
        <Image src="/images/glass-demo/community-chat.png" alt="" width={72} height={48} sizes="72px" />
        <h2 id="community-discussions-heading">{heading}</h2>
        {memberAccess && <MemberUnlocked />}
      </div>
      {!memberAccess && <div id="community-upgrade">
        <LearningUpgrade feature="community_insights" stateCode={stateCode} returnTo={upgradeReturn} signedOut={!session} sampleHref={posts.length ? "#community-message-" + posts[0].id : undefined} />
      </div>}
      {!memberAccess && overview && <p className="community-meta">
        Read a few sample discussions. Pro and Lifetime Pro unlock the full community, including posting and replies.
      </p>}
      {threadId && posts.length > 0 && !memberAccess && <p className="community-meta">
        {COMMUNITY_SAMPLE_POSTS.includes(threadId) ? "Sample discussion" : "Public archive"}
      </p>}
      {(threadId || insight) && (
        <div className="row community-navigation">
          {threadId && <Link href={communityDiscussionPath(insightId)}>Back to {insight ? "insight comments" : "discussions"}</Link>}
          {insight && <Link href={communityDiscussionPath()}>All community discussions</Link>}
        </div>
      )}
      {unavailable ? <p className="card" role="status">
        Discussions are temporarily unavailable. <Link href={returnTo}>Try again</Link>.
      </p> : (
        <>
          {member && (
            <div className="card community-member-panel">
              {member.banned && <p role="status">Your community account is restricted. You can still use your study tools.</p>}
              {member.warnings.length > 0 && (
                <details>
                  <summary>Moderation notices ({member.warnings.length})</summary>
                  <ul>
                    {member.warnings.map((warning, index) => (
                      <li key={warning.createdAt + index} className="community-message">
                        <time dateTime={warning.createdAt}>{dateFormat.format(new Date(warning.createdAt))} UTC</time>
                        <p>{warning.reason}</p>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
              {member.pending.length > 0 && (
                <details>
                  <summary>Awaiting review ({member.pending.length})</summary>
                  <ul>
                    {member.pending.map((message) => (
                      <li key={message.id}>
                        {message.title && <strong>{message.title}</strong>}
                        <p className="community-message">{message.body}</p>
                      </li>
                    ))}
                  </ul>
                  <p className="community-meta">Visible only to you and moderators while under review.</p>
                </details>
              )}
              {memberAccess && !member.banned && <><CommunityNickname nickname={member.nickname} />
                <Link href={`${paths.account}#profile-photo`}>Manage profile photo</Link></>}
            </div>
          )}
          {!threadId && !context.banned && memberAccess && (
            <div className="card" id="discussion-composer">
              <CommunityComposer key={insightId ?? "general"} id={randomUUID()} insightId={insightId} parentId={null} {...composer}
                label={insight ? "Post comment" : "Start a discussion"} />
            </div>
          )}
          {!posts.length && (
            <p className="community-empty">{threadId ? (memberAccess ? "This discussion is unavailable." : "Open the full community with Pro or Lifetime Pro.")
              : memberAccess && !page ? "No posts yet. Start the conversation." : "There are no posts to show here."}</p>
          )}
          {posts.map((post) => (
            <article key={post.id} className="card community-post" id={`community-message-${post.id}`}>
              {!memberAccess && overview && <p className="kicker">Sample</p>}
              <Message post={post} />
              <PostActions post={post} context={context} />
              {threadId && (
                <>
                  <Replies parentId={post.id} threadId={threadId} insightId={insightId} grouped={grouped} context={context} />
                  {!context.banned && <div id="reply-composer">
                    <CommunityComposer key={replyTarget?.id || post.id} id={randomUUID()} insightId={insightId}
                      parentId={replyTarget?.id ?? post.id} {...composer}
                      label={replyTarget ? (memberAccess ? `Reply to ${replyTarget.author}` : `Draft a reply to ${replyTarget.author}`) : memberAccess ? "Post reply" : "Draft a reply"} />
                  </div>}
                </>
              )}
            </article>
          ))}
          {!threadId && !context.banned && !memberAccess && (
            <div className="card" id="discussion-composer">
              <CommunityComposer key={insightId ?? "general"} id={randomUUID()} insightId={insightId} parentId={null}
                {...composer} label={insight ? "Draft a comment" : "Draft a discussion"} />
            </div>
          )}
          {!threadId && (memberAccess || !overview) && (page > 0 || more) && (
            <nav className="row community-navigation" aria-label="Discussion pages">
              {page > 0 && <Link href={communityDiscussionPath(insightId, null, page - 1)}>Previous page</Link>}
              {more && <Link href={communityDiscussionPath(insightId, null, page + 1)}>Next page</Link>}
            </nav>
          )}
        </>
      )}
    </section>
    </>
  );
}
