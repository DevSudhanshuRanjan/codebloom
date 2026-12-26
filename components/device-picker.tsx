"use client";

import { useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronDown, Laptop, Monitor, Proportions, Smartphone, Tablet } from "lucide-react";
import { devices, type Device } from "@/lib/design";
import { Menu, Modal } from "./ui";

const icons = { desktop: Monitor, laptop: Laptop, tablet: Tablet, phone: Smartphone, custom: Proportions };

export function DevicePicker({ device, select }: { device: Device; select: (device: Device) => void }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const DeviceIcon = icons[device.kind];
  return (
    <>
      <Menu label="Device size" className="devices" trigger={
        <button className="device-button flex items-center" aria-label={`Device size: ${device.name}, ${device.width} × ${device.height}`}>
          <DeviceIcon size={17} />
          <span>{device.name}</span>
          <span className="dimensions font-mono">{device.width} × {device.height}</span>
          <ChevronDown size={14} className="text-secondary" />
        </button>
      }>
        {devices.map((preset, i) => {
          const Icon = icons[preset.kind];
          const selected = device.name === preset.name;
          return (
            <div key={preset.name}>
              {i > 0 && devices[i-1].kind !== preset.kind && <div className="menu-rule" />}
              <Popover.Close asChild>
                <button className="option" aria-pressed={selected} onClick={() => select(preset)}>
                  <Icon size={16} className="text-secondary" /> {preset.name}
                  {selected && <Check size={14} className="text-accent" />}
                  <span className="ml-auto font-mono text-xs text-secondary">{preset.width} × {preset.height}</span>
                </button>
              </Popover.Close>
            </div>
          );
        })}
        <div className="menu-rule" />
        <Popover.Close asChild>
          <button className="option" onClick={() => { setError(""); setOpen(true); }}>
            <Proportions size={16} className="text-secondary" /> Custom size
          </button>
        </Popover.Close>
      </Menu>
      <Modal open={open} onOpenChange={setOpen} title="Custom size" className="size-modal">
        <form onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const width = Number(data.get("width"));
          const height = Number(data.get("height"));
          if (width * height > 16_000_000) {
            setError("Reduce the dimensions to 16 megapixels or less.");
            return;
          }
          if (Math.max(width / height, height / width) > 5) {
            setError("The long side can be up to five times the short side.");
            return;
          }
          select({ name: "Custom", kind: "custom", width, height });
          setOpen(false);
        }}>
          <div className="flex gap-4">
            {(["width", "height"] as const).map((dim) => (
              <label key={dim} className="flex min-w-0 flex-1 flex-col gap-2 text-sm">
                {dim === "width" ? "Width" : "Height"} (px)
                <input className="field" type="number" min="100" max="6000" name={dim} required defaultValue={device[dim]} />
              </label>
            ))}
          </div>
          <p className={`mt-3 text-xs ${error ? "text-error" : "text-secondary"}`} role="status">
            {error || "Up to 16 megapixels and a 5∶1 aspect ratio."}
          </p>
          <button className="primary mt-6 w-full">Apply size</button>
        </form>
      </Modal>
    </>
  );
}
