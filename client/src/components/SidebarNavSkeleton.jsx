import { Box, List, ListItem, Skeleton } from '@mui/material';

function NavItemSkeleton({ labelWidth = '58%', indented = false }) {
  return (
    <ListItem
      disablePadding
      sx={{
        mb: indented ? 0.35 : 0.5,
        px: 1.25,
        py: indented ? 0.5 : 0.75,
        minHeight: indented ? 40 : 44,
        borderRadius: 0,
      }}
    >
      <Skeleton
        variant="rounded"
        width={indented ? 28 : 32}
        height={indented ? 28 : 32}
        sx={{ borderRadius: 1.5, flexShrink: 0, mr: indented ? 1.25 : 1.5 }}
      />
      <Skeleton variant="text" width={labelWidth} height={indented ? 20 : 22} sx={{ flex: 1 }} />
      {!indented && (
        <Skeleton variant="circular" width={20} height={20} sx={{ ml: 1, flexShrink: 0 }} />
      )}
    </ListItem>
  );
}

function SidebarNavSkeleton() {
  return (
    <Box aria-busy="true" aria-label="Loading navigation">
      <List disablePadding sx={{ px: 1, py: 1.5 }}>
        <NavItemSkeleton labelWidth="42%" />
        <NavItemSkeleton labelWidth="48%" />
        <NavItemSkeleton labelWidth="52%" />
        <Box sx={{ pl: 1, mb: 0.5 }}>
          <NavItemSkeleton labelWidth="44%" indented />
          <NavItemSkeleton labelWidth="38%" indented />
        </Box>
      </List>
    </Box>
  );
}

export default SidebarNavSkeleton;
