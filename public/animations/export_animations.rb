require 'json'

# Definiciones mínimas para que Marshal.load instancie las clases de RPG Maker XP
module RPG
  class Animation
    attr_accessor :id, :name, :animation_name, :animation_hue, :position, :frame_max, :frames, :timings
    class Frame
      attr_accessor :cell_max, :cell_data, :show_entity
    end
    class Timing
      attr_accessor :frame, :se, :flash_scope, :flash_color, :flash_duration, :condition
    end
  end
  class AudioFile
    attr_accessor :name, :volume, :pitch
  end
end

class Table
  def self._load(bytes)
    dim, nx, ny, nz, _n = bytes.unpack('VVVVV')
    data = bytes[20..-1].unpack('s*')
    { dim: dim, x: nx, y: ny, z: nz, data: data }
  end
end

class Color
  def self._load(bytes)
    bytes.unpack('dddd')
  end
end

class Tone
  def self._load(bytes)
    bytes.unpack('dddd')
  end
end

raw = File.binread('Animations.rxdata')
anims = Marshal.load(raw)

out = anims.compact.map do |a|
  next unless a
  {
    id: a.respond_to?(:id) ? a.id : nil,
    name: a.respond_to?(:name) ? a.name : nil,
    animation_name: a.respond_to?(:animation_name) ? a.animation_name : nil,
    animation_hue: a.respond_to?(:animation_hue) ? a.animation_hue : 0,
    position: a.respond_to?(:position) ? a.position : 1,
    frame_max: a.respond_to?(:frame_max) ? a.frame_max : 0,
    frames: (a.frames || []).map do |f|
      {
        cell_max: f.cell_max,
        show_entity: f.respond_to?(:show_entity) ? f.show_entity : false,
        cell_data: f.cell_data
      }
    end,
    timings: (a.timings || []).map do |t|
      se = t.se
      {
        frame: t.frame,
        flash_scope: t.flash_scope,
        flash_color: t.flash_color,
        flash_duration: t.flash_duration,
        se: se ? { name: se.name, volume: se.volume, pitch: se.pitch } : nil
      }
    end
  }
end.compact

File.write('animations.json', JSON.pretty_generate(out))
puts "Exportadas #{out.size} animaciones a animations.json"
