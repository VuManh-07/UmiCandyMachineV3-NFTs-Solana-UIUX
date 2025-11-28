import { JsonMetadata, TokenStandard, transferV1 } from "@metaplex-foundation/mpl-token-metadata";
import { PublicKey, Umi, publicKey } from "@metaplex-foundation/umi";
import { Box, Text, Divider, SimpleGrid, VStack, Input, Button, HStack, useToast } from "@chakra-ui/react";
import React, { useState } from "react";
import {
  Accordion,
  AccordionItem,
  AccordionButton,
  AccordionPanel,
  AccordionIcon,
} from "@chakra-ui/react";

interface TraitProps {
  heading: string;
  description: string;
}

interface TraitsProps {
  metadata: JsonMetadata;
}
const Trait = ({ heading, description }: TraitProps) => {
  return (
    <Box
      backgroundColor={"#ebebeb"}
      borderRadius={"5px"}
      width={"120px"}
      minHeight={"50px"}
    >
      <VStack>
        <Text fontSize={"sm"}>{heading}</Text>
        <Text fontSize={"sm"} marginTop={"-2"} fontWeight={"semibold"}>
          {description}
        </Text>
      </VStack>
    </Box>
  );
};

const Traits = ({ metadata }: TraitsProps) => {
  if (metadata === undefined || metadata.attributes === undefined) {
    return <></>;
  }

  //find all attributes with trait_type and value
  const traits = metadata.attributes.filter(
    (a) => a.trait_type !== undefined && a.value !== undefined
  );
  const traitList = traits.map((t) => (
    <Trait
      key={t.trait_type}
      heading={t.trait_type ?? ""}
      description={t.value ?? ""}
    />
  ));

  return (
    <>
      <Divider marginTop={"15px"} />
      <SimpleGrid marginTop={"15px"} columns={3} spacing={5}>
        {traitList}
      </SimpleGrid>
    </>
  );
};

export default function Card({
  metadata,
}: {
  metadata: JsonMetadata | undefined;
}) {
  // Get the images from the metadata if animation_url is present use this
  if (!metadata) {
    return <></>;
  }
  const image = metadata.animation_url ?? metadata.image;
  return (
    <Box position={"relative"} width={"full"} overflow={"hidden"}>
      <Box
        key={image}
        height={"sm"}
        position="relative"
        backgroundPosition="center"
        backgroundRepeat="no-repeat"
        backgroundSize="cover"
        backgroundImage={`url(${image})`}
      />
      <Text fontWeight={"semibold"} marginTop={"15px"}>
        {metadata.name}
      </Text>
      <Text>{metadata.description}</Text>
      <Traits metadata={metadata} />
    </Box>
  );
}

type TransferControlsProps = {
  umi: Umi;
  mint: PublicKey;
  onTransferred?: (mint: PublicKey) => void;
};

const TransferControls = ({ umi, mint, onTransferred }: TransferControlsProps) => {
  const [recipient, setRecipient] = useState("");
  const [isTransferring, setIsTransferring] = useState(false);
  const toast = useToast();

  const handleTransfer = async () => {
    if (!recipient.trim()) {
      toast({
        title: "Destination required",
        description: "Nhap vi nhan truoc khi transfer.",
        status: "warning",
      });
      return;
    }

    let destinationPk: PublicKey;
    try {
      destinationPk = publicKey(recipient.trim());
    } catch (error) {
      toast({
        title: "Wallet khong hop le",
        description: "Vui long kiem tra lai dia chi nhan.",
        status: "error",
      });
      return;
    }

    try {
      setIsTransferring(true);
      await transferV1(umi, {
        mint,
        destinationOwner: destinationPk,
        tokenStandard: TokenStandard.NonFungible,
      }).sendAndConfirm(umi);
      toast({
        title: "Transfer thanh cong",
        description: "NFT da duoc gui toi vi moi.",
        status: "success",
      });
      setRecipient("");
      onTransferred?.(mint);
    } catch (error) {
      console.error("Transfer failed", error);
      toast({
        title: "Transfer that bai",
        description: "Thu lai hoac kiem tra phi gas / quyen truy cap.",
        status: "error",
      });
    } finally {
      setIsTransferring(false);
    }
  };

  return (
    <VStack align="stretch" spacing={3} marginTop={4}>
      <Text fontSize="sm" fontWeight="semibold">
        Transfer NFT nay
      </Text>
      <HStack align="flex-end">
        <Input
          placeholder="Vi nhan (Vi Solana)"
          value={recipient}
          onChange={(event) => setRecipient(event.target.value)}
          size="sm"
        />
        <Button
          size="sm"
          colorScheme="teal"
          onClick={handleTransfer}
          isLoading={isTransferring}
        >
          Gui
        </Button>
      </HStack>
    </VStack>
  );
};

type Props = {
  umi: Umi;
  nfts:
    | { mint: PublicKey; offChainMetadata: JsonMetadata | undefined }[]
    | undefined;
  onTransferred?: (mint: PublicKey) => void;
};

export const ShowNft = ({ umi, nfts, onTransferred }: Props) => {
  if (nfts === undefined) {
    return <></>;
  }

  const cards = nfts.map((nft, index) => (
    <AccordionItem key={nft.mint + "Accordion"}>
      <h2>
        <AccordionButton>
          <Box as="span" flex="1" textAlign="left">
            {nft.offChainMetadata?.name}
          </Box>
          <AccordionIcon />
        </AccordionButton>
      </h2>
      <AccordionPanel pb={4}>
        <Card metadata={nft.offChainMetadata} key={nft.mint} />
        <TransferControls umi={umi} mint={nft.mint} onTransferred={onTransferred} />
      </AccordionPanel>
    </AccordionItem>
  ));
  return (
    <Accordion defaultIndex={[0]} allowMultiple={true} >
      {cards}
    </Accordion>
  );
};
